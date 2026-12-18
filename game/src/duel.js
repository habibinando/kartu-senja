// Kartu Senja — aturan duel murni (tanpa DOM, bisa diuji dengan node).
// Giliran: pemain main kartu (energi 3/giliran) → akhiri giliran → rival
// bermain → pemain menarik kartu. Kombo: rantai suit sama, pasangan rank
// sama, urutan rank berurutan — kartu harus dikombinasikan lebih dari satu cara.
import { CONFIG, CERITA_LADDER } from './config.js';
import { suitBeats } from './suits.js';
import { buildSenjaDeck, drawSenjaCards, mulberry32, shuffleSenjaDeck } from './seededDeck.js';

function makeFighter(hp) {
  return { hp, maxHp: hp, shield: 0, hand: [], burn: 0, burnTurns: 0, doubleNext: false };
}

export function createDuel({ mode = 'cerita', seed = 1, rivalIndex = 0, endlessLevel = 1, dailyLabel = '' } = {}) {
  const rng = mulberry32(seed);
  const rival = rivalForMode(mode, rivalIndex, endlessLevel);
  const deck = shuffleSenjaDeck(buildSenjaDeck(), rng);
  const state = {
    mode,
    seed,
    rivalIndex,
    endlessLevel,
    dailyLabel,
    rival,
    rng,
    deck,
    discard: [],
    player: makeFighter(CONFIG.playerMaxHp),
    rivalFighter: makeFighter(rival.hp),
    energy: CONFIG.energyPerTurn,
    turn: 'player',
    turnNumber: 1,
    score: 0,
    reshuffles: 0,
    cardsPlayed: 0,
    combosFired: 0,
    screen: 'duel',
    log: `Duel melawan ${rival.name} dimulai.`,
    banner: null,
    playedThisTurn: [],
    lastPlayedSuit: null,
    events: [],
  };
  dealSenjaOpening(state);
  return state;
}

export function rivalForMode(mode, rivalIndex, endlessLevel) {
  if (mode === 'tanpaAkhir') {
    const base = CERITA_LADDER[Math.min(endlessLevel - 1, CERITA_LADDER.length - 1)];
    return {
      ...base,
      name: `${base.name} · Lv ${endlessLevel}`,
      hp: 24 + endlessLevel * 2,
      skill: Math.min(0.95, 0.5 + endlessLevel * 0.05),
    };
  }
  if (mode === 'harian') {
    const pick = CERITA_LADDER[rivalIndex % CERITA_LADDER.length];
    return { ...pick, name: `${pick.name} (Harian)` };
  }
  return CERITA_LADDER[rivalIndex % CERITA_LADDER.length];
}

function dealSenjaOpening(state) {
  const p = drawSenjaCards(state.deck, state.discard, CONFIG.handSize, state.rng);
  state.player.hand = p.drawn;
  state.deck = p.deck;
  state.discard = p.discard;
  state.reshuffles += p.reshuffles;
  const r = drawSenjaCards(state.deck, state.discard, CONFIG.handSize, state.rng);
  state.rivalFighter.hand = r.drawn;
  state.deck = r.deck;
  state.discard = r.discard;
  state.reshuffles += r.reshuffles;
}

function fighterOf(state, side) {
  return side === 'player' ? state.player : state.rivalFighter;
}

function foeOf(state, side) {
  return side === 'player' ? state.rivalFighter : state.player;
}

// Bonus kombo untuk kartu yang dimainkan sekarang, dari kartu yang sudah
// dimainkan giliran ini. Mengembalikan { bonus, kinds: [] }.
export function comboBonusFor(state, card) {
  const played = state.playedThisTurn;
  let bonus = 0;
  const kinds = [];
  if (played.length > 0) {
    const prev = played[played.length - 1];
    if (prev.suit === card.suit && card.suit !== 'senja') {
      const sameSuitCount = played.filter((c) => c.suit === card.suit).length;
      bonus += sameSuitCount === 1 ? CONFIG.chainBonusSecond : CONFIG.chainBonusThird;
      kinds.push('rantai');
    }
    if (prev.rank !== 0 && card.rank !== 0 && Math.abs(prev.rank - card.rank) === 1) {
      bonus += CONFIG.sequenceBonus;
      kinds.push('urutan');
    }
  }
  if (card.rank !== 0 && played.some((c) => c.rank === card.rank)) {
    bonus += CONFIG.pairBonus;
    kinds.push('pasangan');
  }
  return { bonus, kinds };
}

function applySenjaDamage(state, side, amount, events) {
  const foe = foeOf(state, side);
  let left = amount;
  if (foe.shield > 0) {
    const absorbed = Math.min(foe.shield, left);
    foe.shield -= absorbed;
    left -= absorbed;
    events.push({ type: 'shield', side: side === 'player' ? 'rival' : 'player', absorbed });
  }
  if (left > 0) {
    foe.hp = Math.max(0, foe.hp - left);
    if (side === 'player') state.score += left;
  }
  return left;
}

// Mainkan satu kartu. Mengembalikan { ok, events, reason? }.
export function playSenjaCard(state, side, cardId) {
  const events = [];
  if (state.screen !== 'duel') return { ok: false, events, reason: 'bukan duel' };
  if (state.turn !== side) return { ok: false, events, reason: 'bukan giliranmu' };
  const fighter = fighterOf(state, side);
  const idx = fighter.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return { ok: false, events, reason: 'kartu tidak di tangan' };
  const card = fighter.hand[idx];
  if (side === 'player' && card.cost > state.energy) {
    return { ok: false, events, reason: 'energi tidak cukup' };
  }
  if (side === 'player') state.energy -= card.cost;
  fighter.hand.splice(idx, 1);
  state.discard.push(card);
  state.cardsPlayed++;
  const combo = comboBonusFor(state, card);
  state.playedThisTurn.push(card);
  state.lastPlayedSuit = card.suit;
  if (combo.kinds.length > 0) {
    state.combosFired++;
    state.banner = `KOMBO ${combo.kinds.join(' + ').toUpperCase()}! +${combo.bonus}`;
  }

  const foe = foeOf(state, side);
  let damage = 0;
  let healed = 0;
  let shielded = 0;
  if (card.kind === 'serang') {
    damage = card.power + combo.bonus;
    if (suitBeats(card.suit, state.lastFoeSuit || '')) {
      damage = Math.round(damage * CONFIG.advantageMultiplier);
      events.push({ type: 'advantage', side, suit: card.suit });
    }
    if (fighter.doubleNext) {
      damage *= 2;
      fighter.doubleNext = false;
      events.push({ type: 'double', side });
    }
    damage = applySenjaDamage(state, side, damage, events);
  } else if (card.kind === 'tameng') {
    shielded = card.power + combo.bonus;
    fighter.shield += shielded;
  } else if (card.kind === 'pulih') {
    healed = Math.min(card.power + combo.bonus, fighter.maxHp - fighter.hp);
    fighter.hp += healed;
  } else if (card.kind === 'kuasa') {
    applySuitPower(state, side, card, events);
  } else if (card.kind === 'senja') {
    applySenjaSpecial(state, side, card, events);
  }
  if (side === 'player') state.score += combo.bonus;
  events.unshift({
    type: 'play', side, card, damage, healed, shielded,
    combo: combo.kinds, comboBonus: combo.bonus,
  });
  state.log = describeSenjaPlay(side, card, damage, healed, shielded, combo);
  state.lastFoeSuit = card.suit;
  checkSenjaEnd(state, events);
  return { ok: true, events };
}

function applySuitPower(state, side, card, events) {
  const fighter = fighterOf(state, side);
  const foe = foeOf(state, side);
  if (card.suit === 'lampion') {
    foe.burn = CONFIG.burnDamage;
    foe.burnTurns = CONFIG.burnTurns;
    events.push({ type: 'burn', side: side === 'player' ? 'rival' : 'player', amount: CONFIG.burnDamage, turns: CONFIG.burnTurns });
  } else if (card.suit === 'ombak') {
    const d = drawSenjaCards(state.deck, state.discard, 2, state.rng);
    fighter.hand.push(...d.drawn);
    state.deck = d.deck;
    state.discard = d.discard;
    state.reshuffles += d.reshuffles;
    events.push({ type: 'draw', side, count: d.drawn.length });
  } else if (card.suit === 'daun') {
    fighter.shield += 6;
    const healed = Math.min(3, fighter.maxHp - fighter.hp);
    fighter.hp += healed;
    events.push({ type: 'shield', side, absorbed: 0, gained: 6, healed });
  } else if (card.suit === 'bintang') {
    fighter.doubleNext = true;
    events.push({ type: 'doubleReady', side });
  }
}

function applySenjaSpecial(state, side, card, events) {
  const fighter = fighterOf(state, side);
  const foe = foeOf(state, side);
  if (card.specialName === 'Matahari Terbenam') {
    const dmg = applySenjaDamage(state, side, 8, events);
    foe.burn = CONFIG.burnDamage;
    foe.burnTurns = CONFIG.burnTurns;
    events.push({ type: 'burn', side: side === 'player' ? 'rival' : 'player', amount: CONFIG.burnDamage, turns: CONFIG.burnTurns, damage: dmg });
  } else if (card.specialName === 'Bulan Purnama') {
    const healed = Math.min(8, fighter.maxHp - fighter.hp);
    fighter.hp += healed;
    events.push({ type: 'heal', side, healed });
  } else if (card.specialName === 'Angin Senja') {
    const d = drawSenjaCards(state.deck, state.discard, 2, state.rng);
    fighter.hand.push(...d.drawn);
    state.deck = d.deck;
    state.discard = d.discard;
    state.reshuffles += d.reshuffles;
    events.push({ type: 'draw', side, count: d.drawn.length });
  } else if (card.specialName === 'Api Lampion') {
    const dmg = applySenjaDamage(state, side, 6, events);
    foe.burn = CONFIG.burnDamage;
    foe.burnTurns = CONFIG.burnTurns;
    events.push({ type: 'burn', side: side === 'player' ? 'rival' : 'player', amount: CONFIG.burnDamage, turns: CONFIG.burnTurns, damage: dmg });
  }
}

function describeSenjaPlay(side, card, damage, healed, shielded, combo) {
  const who = side === 'player' ? 'Kamu' : 'Rival';
  const label = cardLabel(card);
  let text = `${who} memainkan ${label}`;
  if (damage > 0) text += ` — ${damage} damage`;
  if (healed > 0) text += ` — pulih ${healed}`;
  if (shielded > 0) text += ` — perisai ${shielded}`;
  if (combo.kinds.length > 0) text += ` — kombo ${combo.kinds.join('+')} +${combo.bonus}`;
  return text + '.';
}

export function cardLabel(card) {
  if (card.kind === 'senja') return card.specialName;
  const kindName = { serang: 'Serang', tameng: 'Tameng', pulih: 'Pulih', kuasa: 'Kuasa' }[card.kind];
  return `${kindName} ${card.rank}`;
}

// Bakar di awal giliran pihak yang terbakar.
function tickSenjaBurn(state, side, events) {
  const fighter = fighterOf(state, side);
  if (fighter.burnTurns > 0 && fighter.burn > 0) {
    fighter.hp = Math.max(0, fighter.hp - fighter.burn);
    fighter.burnTurns--;
    events.push({ type: 'burnTick', side, amount: fighter.burn });
    if (side === 'player') state.score += 0;
    if (fighter.burnTurns === 0) fighter.burn = 0;
  }
}

export function checkSenjaEnd(state, events) {
  if (state.player.hp <= 0 && state.rivalFighter.hp <= 0) {
    state.screen = 'lose';
    state.log = 'Keduanya tumbang — seri, tapi duel ini kalah.';
    events.push({ type: 'lose', reason: 'both' });
    return;
  }
  if (state.rivalFighter.hp <= 0) {
    state.screen = 'win';
    const bonus = CONFIG.winBonus + state.player.hp * CONFIG.winHpBonusPerPoint;
    state.score += bonus;
    if (state.mode === 'tanpaAkhir') state.score += state.endlessLevel * 50;
    state.log = `Menang! Bonus ${bonus} skor.`;
    events.push({ type: 'win', bonus });
  } else if (state.player.hp <= 0) {
    state.screen = 'lose';
    state.log = 'Kamu kalah — nyawamu habis.';
    events.push({ type: 'lose', reason: 'hp' });
  }
}

// Akhiri giliran pemain: rival bermain (diputuskan aiRival), lalu pemain
// menarik kartu dan giliran kembali. Mengembalikan semua event giliran rival.
export function endPlayerTurn(state, chooseRivalCards) {
  const events = [];
  if (state.screen !== 'duel' || state.turn !== 'player') return events;
  state.turn = 'rival';
  state.playedThisTurn = [];
  // Perisai hanya bertahan satu giliran lawan: perisai rival yang didapat
  // giliran lalu sudah menahan serangan pemain — kini hangus.
  state.rivalFighter.shield = 0;
  tickSenjaBurn(state, 'rival', events);
  if (state.screen !== 'duel') { checkSenjaEnd(state, events); return events; }
  const rd = drawSenjaCards(state.deck, state.discard, CONFIG.drawPerTurn, state.rng);
  state.rivalFighter.hand.push(...rd.drawn);
  state.deck = rd.deck;
  state.discard = rd.discard;
  state.reshuffles += rd.reshuffles;
  if (rd.drawn.length > 0) events.push({ type: 'draw', side: 'rival', count: rd.drawn.length });
  const picks = chooseRivalCards(state);
  for (const cardId of picks) {
    const res = playSenjaCard(state, 'rival', cardId);
    events.push(...res.events);
    if (state.screen !== 'duel') break;
  }
  if (state.screen !== 'duel') return events;
  state.turn = 'player';
  state.turnNumber++;
  state.energy = CONFIG.energyPerTurn;
  state.playedThisTurn = [];
  // Perisai pemain yang didapat giliran lalu sudah menahan serangan rival.
  state.player.shield = 0;
  tickSenjaBurn(state, 'player', events);
  if (state.screen !== 'duel') { checkSenjaEnd(state, events); return events; }
  const d = drawSenjaCards(state.deck, state.discard, CONFIG.drawPerTurn, state.rng);
  state.player.hand.push(...d.drawn);
  state.deck = d.deck;
  state.discard = d.discard;
  state.reshuffles += d.reshuffles;
  if (d.drawn.length > 0) events.push({ type: 'draw', side: 'player', count: d.drawn.length });
  state.log = `Giliran ${state.turnNumber} — giliranmu. Energi penuh.`;
  return events;
}

// Duel berikutnya di tangga cerita / tanpa akhir.
export function nextSenjaDuel(state) {
  if (state.mode === 'cerita') {
    return createDuel({ mode: 'cerita', seed: state.seed + 101, rivalIndex: state.rivalIndex + 1 });
  }
  if (state.mode === 'tanpaAkhir') {
    return createDuel({ mode: 'tanpaAkhir', seed: state.seed + 101, endlessLevel: state.endlessLevel + 1 });
  }
  return createDuel({ mode: state.mode, seed: state.seed + 101, rivalIndex: state.rivalIndex, dailyLabel: state.dailyLabel });
}
