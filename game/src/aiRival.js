// Kartu Senja — otak rival: bermain taktis, bukan acak.
// Rival menahan kartu bertahan saat nyawa tipis, menyerang saat pemain
// nyaris kalah, merangkai suit yang sama, dan menghemat energi untuk kartu
// kuasa. Skill rival menentukan seberapa sering ia memilih kartu terbaik.
import { CONFIG } from './config.js';
import { suitBeats } from './suits.js';
import { comboBonusFor } from './duel.js';

function valueSenjaCard(state, card) {
  const me = state.rivalFighter;
  const foe = state.player;
  let value = 0;
  if (card.kind === 'serang') {
    value = card.power * 1.2;
    if (foe.hp <= card.power + 4) value += 12; // finisher
    if (foe.hp <= 8) value += 5;
    if (state.lastFoeSuit && suitBeats(card.suit, state.lastFoeSuit)) value += 4;
    if (me.doubleNext) value += card.power; // gandakan serangan besar
  } else if (card.kind === 'tameng') {
    value = card.power * 0.8;
    if (me.hp <= 10) value += 8;
    if (foe.hp <= 6) value -= 4; // jangan bertahan saat bisa menang
  } else if (card.kind === 'pulih') {
    const missing = me.maxHp - me.hp;
    value = Math.min(card.power, missing) * 1.1;
    if (me.hp <= 10) value += 8;
    if (missing === 0) value = -10;
  } else if (card.kind === 'kuasa') {
    value = 7;
    if (card.suit === 'lampion' && foe.hp <= 12) value += 5;
    if (card.suit === 'ombak' && me.hand.length <= 2) value += 5;
    if (card.suit === 'daun' && me.hp <= 12) value += 6;
    if (card.suit === 'bintang') value += 3;
  } else if (card.kind === 'senja') {
    value = 9;
    if (card.specialName === 'Bulan Purnama' && me.hp >= me.maxHp - 2) value = -5;
  }
  // Kombo: kartu yang merangkai suit / pasangan / urutan lebih berharga.
  const combo = comboBonusFor(state, card);
  value += combo.bonus * 1.5;
  // Efisiensi energi: kartu murah yang kuat didahulukan.
  value -= card.cost * 0.6;
  return value;
}

// Pilih kartu yang dimainkan rival giliran ini (daftar id, berurutan).
// Rival punya energi yang sama: 3 per giliran. Pemilihan rakus: tiap
// langkah, nilai ulang sisa tangan dengan kombo yang sudah dirangkai.
export function chooseRivalCards(state) {
  const picks = [];
  let energy = CONFIG.energyPerTurn;
  const rng = state.rng;
  const remaining = state.rivalFighter.hand.slice();
  const simulatedPlayed = [];
  const savedPlayed = state.playedThisTurn;
  state.playedThisTurn = simulatedPlayed;
  try {
    while (energy > 0 && remaining.length > 0) {
      const scored = remaining
        .filter((card) => card.cost <= energy)
        .map((card) => ({ card, value: valueSenjaCard(state, card) }));
      if (scored.length === 0) break;
      scored.sort((a, b) => b.value - a.value);
      const best = scored[0];
      if (best.value <= 0 && picks.length > 0) break;
      // Rival berketerampilan rendah kadang melewatkan kartu terbaik.
      let chosen = best;
      if (rng() > (state.rival.skill ?? 0.6) && scored.length > 1) {
        chosen = scored[1 + Math.floor(rng() * (scored.length - 1))];
      }
      picks.push(chosen.card.id);
      energy -= chosen.card.cost;
      simulatedPlayed.push(chosen.card);
      remaining.splice(remaining.indexOf(chosen.card), 1);
      if (picks.length >= 3) break;
      if (picks.length >= 2 && rng() < 0.3) break;
    }
  } finally {
    state.playedThisTurn = savedPlayed;
  }
  return picks;
}
