// Kartu Senja — titik masuk: loop permainan + mode staged (?shot=...).
import { createDuel, playSenjaCard, endPlayerTurn, nextSenjaDuel } from './duel.js';
import { chooseRivalCards } from './aiRival.js';
import { renderTable } from './renderTable.js';
import { createSenjaAudio } from './audio.js';
import { attachSenjaInput, animateRivalTurn } from './input.js';
import { shotParam, stagedSenjaState } from './shots.js';
import { hashSenjaSeed } from './seededDeck.js';

const audio = createSenjaAudio();
const ui = { selectedId: null, flying: null, muted: false, animating: false };
let state = createDuel({ mode: 'cerita', seed: hashSenjaSeed('kartu-senja-awal'), rivalIndex: 0 });
state.screen = 'title';

const shot = shotParam();
const staged = shot !== null;

function render() {
  renderTable(state, ui);
}

function startMode(mode) {
  const seed = mode === 'harian'
    ? hashSenjaSeed(`harian-${new Date().toISOString().slice(0, 10)}`)
    : hashSenjaSeed(`kartu-senja-${mode}-${Date.now() % 100000}`);
  const rivalIndex = mode === 'harian' ? seed % 5 : 0;
  state = createDuel({ mode, seed, rivalIndex, dailyLabel: mode === 'harian' ? new Date().toISOString().slice(0, 10) : '' });
  ui.selectedId = null;
  ui.flying = null;
  render();
}

function playCard(cardId) {
  if (staged || ui.animating) return;
  if (state.screen !== 'duel' || state.turn !== 'player') return;
  const card = state.player.hand.find((c) => c.id === cardId);
  if (!card) return;
  if (card.cost > state.energy) { audio.error(); return; }
  ui.animating = true;
  ui.flying = { card, side: 'player' };
  audio.playCard();
  render();
  setTimeout(() => {
    ui.flying = null;
    const res = playSenjaCard(state, 'player', cardId);
    if (res.ok) {
      if (res.events.some((e) => e.combo && e.combo.length > 0)) audio.combo();
      else if (res.events.some((e) => e.type === 'play' && e.damage > 0)) audio.hurt();
      else if (res.events.some((e) => e.type === 'play' && e.healed > 0)) audio.heal();
      if (state.screen === 'win') audio.win();
      else if (state.screen === 'lose') audio.lose();
    }
    state.banner = null;
    ui.animating = false;
    render();
  }, 420);
}

function endTurn() {
  if (staged || ui.animating) return;
  if (state.screen !== 'duel' || state.turn !== 'player') return;
  ui.animating = true;
  state.banner = null;
  animateRivalTurn(state, ui, audio, render, () => {
    ui.animating = false;
    audio.turn();
    render();
  });
}

const hooks = {
  playCard,
  endTurn,
  toggleMute() { ui.muted = audio.toggleMute(); render(); },
  startMode,
  nextDuel() {
    const keepScore = state.score;
    const next = nextSenjaDuel(state);
    next.score = state.mode === 'cerita' ? keepScore : 0;
    state = next;
    ui.selectedId = null;
    render();
  },
  retryDuel() {
    state = createDuel({ mode: state.mode, seed: state.seed, rivalIndex: state.rivalIndex, endlessLevel: state.endlessLevel, dailyLabel: state.dailyLabel });
    ui.selectedId = null;
    render();
  },
  toTitle() {
    state.screen = 'title';
    render();
  },
};

if (staged) {
  const stagedResult = stagedSenjaState(shot);
  state = stagedResult.state;
  ui.flying = stagedResult.flying;
  render();
} else {
  attachSenjaInput(() => state, ui, audio, hooks);
  render();
}

// Ekspos untuk playtest headless (bukan bagian permainan).
window.__kartuSenja = {
  get state() { return state; },
  hooks,
  ui,
};
