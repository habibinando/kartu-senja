// Kartu Senja — input mouse + keyboard: klik kartu, 1–5, Enter, M, R, Esc.
import { endPlayerTurn, playSenjaCard } from './duel.js';
import { chooseRivalCards } from './aiRival.js';

export function attachSenjaInput(getState, ui, audio, hooks) {
  const playerHand = document.getElementById('player-hand');
  playerHand.addEventListener('click', (ev) => {
    const el = ev.target.closest('.card');
    if (!el || !el.dataset.cardId) return;
    hooks.playCard(el.dataset.cardId);
  });
  document.getElementById('end-turn').addEventListener('click', () => hooks.endTurn());
  document.getElementById('hud-mute').addEventListener('click', () => hooks.toggleMute());
  document.getElementById('overlay').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button');
    if (!btn) return;
    if (btn.dataset.mode) hooks.startMode(btn.dataset.mode);
    else if (btn.dataset.action === 'next') hooks.nextDuel();
    else if (btn.dataset.action === 'retry') hooks.retryDuel();
    else if (btn.dataset.action === 'title') hooks.toTitle();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const state = getState();
    const key = ev.key;
    if (key >= '1' && key <= '5') {
      const card = state.player.hand[Number(key) - 1];
      if (card) hooks.playCard(card.id);
      return;
    }
    if (key === 'Enter') { hooks.endTurn(); return; }
    if (key === 'm' || key === 'M') { hooks.toggleMute(); return; }
    if (key === 'r' || key === 'R') { hooks.retryDuel(); return; }
    if (key === 'Escape') { hooks.toTitle(); }
  });
}

// Satu giliran rival dianimasikan: kartu rival muncul satu per satu
// (jeda 650 ms), lalu giliran kembali ke pemain.
export function animateRivalTurn(state, ui, audio, render, done) {
  const events = endPlayerTurn(state, chooseRivalCards);
  let i = 0;
  function step() {
    if (i >= events.length) { done(); return; }
    const ev = events[i++];
    if (ev.type === 'play' && ev.side === 'rival') {
      ui.flying = { card: ev.card, side: 'rival' };
      audio.playCard();
      render();
      setTimeout(() => { ui.flying = null; render(); step(); }, 650);
      return;
    }
    if (ev.type === 'win') audio.win();
    else if (ev.type === 'lose') audio.lose();
    else if (ev.type === 'burnTick' && ev.side === 'player') audio.hurt();
    render();
    setTimeout(step, 180);
  }
  step();
}
