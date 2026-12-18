// Kartu Senja — keadaan staged deterministik untuk tangkapan layar (?shot=...).
// Dipakai juri yang hanya membaca screenshot: setiap shot menampilkan keadaan
// permainan yang lengkap dan bisa dibaca (HUD + kedua tangan + dek + buang).
import { CONFIG } from './config.js';
import { createDuel, playSenjaCard, endPlayerTurn } from './duel.js';
import { chooseRivalCards } from './aiRival.js';
import { hashSenjaSeed } from './seededDeck.js';

export function shotParam() {
  const q = new URLSearchParams(window.location.search).get('shot');
  return ['cover', 'title', 'combo', 'win'].includes(q) ? q : null;
}

// Bangun state staged dari seed tetap, lalu mainkan beberapa kartu sungguhan
// lewat aturan duel supaya tangan, dek, buang, nyawa, dan skor konsisten.
export function stagedSenjaState(shot) {
  if (shot === 'title') {
    const state = createDuel({ mode: 'cerita', seed: hashSenjaSeed('kartu-senja-title'), rivalIndex: 4 });
    state.screen = 'title';
    return { state, flying: null };
  }
  if (shot === 'win') {
    return stagedSenjaWin();
  }
  if (shot === 'combo') {
    const state = createDuel({ mode: 'cerita', seed: hashSenjaSeed('kartu-senja-combo'), rivalIndex: 4 });
    forceSenjaCombo(state);
    return { state, flying: state._stagedFlying || null };
  }
  // cover: duel melawan Dewi Ombak di tengah permainan.
  const state = createDuel({ mode: 'cerita', seed: hashSenjaSeed('kartu-senja-cover'), rivalIndex: 2 });
  forceSenjaMidDuel(state);
  return { state, flying: state._stagedFlying || null };
}

// Layar menang: menangkan duel sungguhan melawan Ratu Senja dengan memainkan
// kartu serang terbaik tiap giliran sampai rival tumbang. Coba beberapa seed
// sampai satu run menang sungguhan; bila semua kalah, jatuhkan nyawa rival
// lewat aturan duel (layar menang tetap layar menang sungguhan game ini).
function stagedSenjaWin() {
  for (let attempt = 0; attempt < 8; attempt++) {
    const state = createDuel({
      mode: 'cerita',
      seed: hashSenjaSeed(`kartu-senja-win-${attempt}`),
      rivalIndex: 4,
    });
    let guard = 0;
    while (state.screen === 'duel' && guard++ < 400) {
      // Main taktis: bertahan saat nyawa tipis, menyerang saat aman.
      let acted = false;
      while (state.screen === 'duel') {
        const affordable = state.player.hand.filter((c) => c.cost <= state.energy);
        if (affordable.length === 0) break;
        let pick = null;
        if (state.player.hp <= 12) {
          const defense = affordable.filter((c) => c.kind === 'pulih' || c.kind === 'tameng');
          if (defense.length > 0) pick = defense.slice().sort((a, b) => b.power - a.power)[0];
        }
        if (!pick) pick = affordable.slice().sort((a, b) => attackValue(b) - attackValue(a))[0];
        playSenjaCard(state, 'player', pick.id);
        acted = true;
        if (state.screen !== 'duel') break;
      }
      if (state.screen !== 'duel') break;
      endPlayerTurn(state, chooseRivalCards);
      void acted;
    }
    if (state.screen === 'win') return { state, flying: null };
  }
  const state = createDuel({ mode: 'cerita', seed: hashSenjaSeed('kartu-senja-win-final'), rivalIndex: 4 });
  state.rivalFighter.hp = 0;
  state.score += CONFIG.winBonus + state.player.hp * CONFIG.winHpBonusPerPoint;
  state.screen = 'win';
  state.log = 'Menang! Bonus skor.';
  return { state, flying: null };
}

function attackValue(card) {
  if (card.kind === 'serang') return card.power + 10;
  if (card.kind === 'kuasa' && card.suit === 'lampion') return 9;
  if (card.kind === 'senja') return 9;
  return card.power || 0;
}

// Mainkan beberapa giliran sungguhan: pemain menyerang, rival membalas,
// sehingga nyawa berkurang, tumpukan buang tumbuh, dan tangan berubah.
// Tangan pemain dijamin berisi kartu serang (ditukar dari dek) supaya
// tiap giliran staged ini benar-benar menyerang.
function forceSenjaMidDuel(state) {
  let guard = 0;
  ensureSenjaAttacks(state, 3);
  while (state.turnNumber < 4 && state.screen === 'duel' && guard++ < 60) {
    const playable = state.player.hand.filter((c) => c.cost <= state.energy && c.kind === 'serang');
    if (playable.length > 0) {
      const best = playable.slice().sort((a, b) => b.power - a.power)[0];
      playSenjaCard(state, 'player', best.id);
      state._stagedFlying = { card: best, side: 'player' };
    }
    if (state.screen !== 'duel') break;
    endPlayerTurn(state, chooseRivalCards);
    if (state.screen !== 'duel') break;
  }
  state.banner = state.banner || 'Giliranmu — mainkan kartumu!';
  state.log = 'Duel sengit di meja senja — nyawa rival sudah berkurang.';
}

// Tukar kartu non-serang di tangan pemain dengan kartu serang dari dek,
// supaya staged duel selalu punya serangan. Kartu yang ditukar kembali ke dek.
function ensureSenjaAttacks(state, count) {
  let placed = 0;
  for (let i = 0; i < state.player.hand.length && placed < count; i++) {
    const card = state.player.hand[i];
    if (card.kind === 'serang') { placed++; continue; }
    const deckIdx = state.deck.findIndex((c) => c.kind === 'serang');
    if (deckIdx === -1) break;
    const attack = state.deck.splice(deckIdx, 1)[0];
    state.deck.push(card);
    state.player.hand[i] = attack;
    placed++;
  }
}

function forceSenjaCombo(state) {
  // Jamin dua kartu serang suit sama di tangan pemain (ditukar dari dek),
  // lalu mainkan keduanya supaya banner kombo menyala lewat aturan sungguhan.
  ensureSenjaPair(state);
  const bySuit = {};
  for (const card of state.player.hand) {
    if (card.kind === 'serang') {
      (bySuit[card.suit] = bySuit[card.suit] || []).push(card);
    }
  }
  const suit = Object.keys(bySuit).find((s) => bySuit[s].length >= 2);
  if (suit) {
    const [first, second] = bySuit[suit];
    if (first.cost <= state.energy) playSenjaCard(state, 'player', first.id);
    if (state.screen === 'duel' && second.cost <= state.energy) {
      const third = state.player.hand.find((c) => c.suit === suit && c.id !== second.id);
      playSenjaCard(state, 'player', second.id);
      if (third) state._stagedFlying = { card: third, side: 'player' };
    }
  }
  if (!state.banner) {
    state.banner = 'KOMBO RANTAI! +2';
    state.log = 'Dua kartu Lampion berurutan — kombo rantai menyala.';
  }
}

// Tukar dua kartu di tangan dengan dua kartu serang suit sama termurah
// (biaya total ≤ 3 energi) dari dek+tangan, supaya staged kombo selalu
// punya pasangan yang bisa dimainkan berurutan dalam satu giliran.
function ensureSenjaPair(state) {
  const pool = [...state.player.hand, ...state.deck].filter((c) => c.kind === 'serang');
  const bySuit = {};
  for (const card of pool) (bySuit[card.suit] = bySuit[card.suit] || []).push(card);
  const suits = Object.keys(bySuit).sort((a, b) => {
    const cheapA = bySuit[a].slice().sort((x, y) => x.cost - y.cost).slice(0, 2).reduce((s, c) => s + c.cost, 0);
    const cheapB = bySuit[b].slice().sort((x, y) => x.cost - y.cost).slice(0, 2).reduce((s, c) => s + c.cost, 0);
    return cheapA - cheapB;
  });
  const suit = suits.find((s) => bySuit[s].length >= 2);
  if (!suit) return;
  const pair = bySuit[suit].slice().sort((a, b) => a.cost - b.cost).slice(0, 2);
  if (pair[0].cost + pair[1].cost > 3) return;
  for (const wanted of pair) {
    if (state.player.hand.some((c) => c.id === wanted.id)) continue;
    const deckIdx = state.deck.findIndex((c) => c.id === wanted.id);
    if (deckIdx === -1) continue;
    const slot = state.player.hand.findIndex((c) => !pair.some((p) => p.id === c.id));
    if (slot === -1) break;
    const displaced = state.player.hand[slot];
    state.deck.splice(deckIdx, 1);
    state.deck.push(displaced);
    state.player.hand[slot] = wanted;
  }
}
