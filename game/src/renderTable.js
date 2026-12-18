// Kartu Senja — render meja: tangan pemain & rival, dek, tumpukan buang,
// bar nyawa, energi, banner kombo, dan layar judul/menang/kalah.
// Render DOM murni dari state; animasi kartu masuk via CSS.
import { CONFIG, CERITA_LADDER, MODES, SCOPE_LINE } from './config.js';
import { SUITS, SUIT_POWER_NAMES, SUIT_POWER_BLURBS } from './suits.js';
import { cardLabel } from './duel.js';

const $ = (id) => document.getElementById(id);

function suitGlyph(card) { return SUITS[card.suit].glyph; }

export function cardFaceText(card) {
  if (card.kind === 'senja') return { kind: card.specialName, blurb: card.specialBlurb };
  const names = { serang: 'Serang', tameng: 'Tameng', pulih: 'Pulih', kuasa: SUIT_POWER_NAMES[card.suit] };
  const blurbs = {
    serang: `Damage ${card.power}`,
    tameng: `Perisai ${card.power}`,
    pulih: `Pulih ${card.power}`,
    kuasa: SUIT_POWER_BLURBS[card.suit],
  };
  return { kind: names[card.kind], blurb: blurbs[card.kind] };
}

export function makeSenjaCardElement(card, { faceDown = false, playable = false, affordable = true, selected = false } = {}) {
  const el = document.createElement('div');
  if (faceDown) {
    el.className = 'card back';
    el.innerHTML = '<div class="backglyph">🌇</div>';
    return el;
  }
  const face = cardFaceText(card);
  const suit = SUITS[card.suit];
  el.className = `card suit-${card.suit}${playable ? ' playable' : ''}${affordable ? '' : ' unaffordable'}${selected ? ' selected' : ''}`;
  el.dataset.cardId = card.id;
  const rankText = card.kind === 'senja' ? '★' : String(card.rank);
  el.innerHTML =
    `<div class="corner"><div class="rank">${rankText}</div><div class="glyph">${suitGlyph(card)}</div></div>` +
    `<div class="cost">${card.cost}</div>` +
    `<div class="big">${suitGlyph(card)}</div>` +
    `<div class="kind">${face.kind}</div>` +
    `<div class="blurb">${face.blurb}</div>` +
    `<div class="suitband"></div>`;
  el.title = `${suit.name} · ${face.kind} · biaya ${card.cost} energi`;
  return el;
}

function statusSenjaLine(fighter) {
  const parts = [];
  if (fighter.shield > 0) parts.push(`<span class="shield">🛡 Perisai ${fighter.shield}</span>`);
  if (fighter.burnTurns > 0) parts.push(`<span class="burn">🔥 Bakar ${fighter.burn} × ${fighter.burnTurns} giliran</span>`);
  if (fighter.doubleNext) parts.push(`<span class="dbl">✨ Serangan berikut 2×</span>`);
  return parts.join(' · ');
}

function hpFill(el, textEl, fighter) {
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  el.style.width = `${pct}%`;
  textEl.textContent = `${fighter.hp} / ${fighter.maxHp}`;
}

let lastHandSig = '';
let lastOverlayKey = '';

export function renderTable(state, ui) {
  // HUD
  $('hud-mode').textContent = MODES[state.mode].name + (state.mode === 'tanpaAkhir' ? ` · Lv ${state.endlessLevel}` : state.mode === 'cerita' ? ` · Rival ${Math.min(state.rivalIndex + 1, 5)}/5` : '');
  $('hud-rival').textContent = `Rival: ${state.rival.name}`;
  $('hud-turn').textContent = `Giliran ${state.turnNumber} · ${state.turn === 'player' ? 'Giliranmu' : 'Giliran rival'}`;
  $('hud-score').textContent = `Skor: ${state.score}`;
  $('hud-deck').textContent = `Dek: ${state.deck.length}`;
  $('hud-discard').textContent = `Buang: ${state.discard.length}`;
  $('hud-mute').textContent = ui.muted ? '🔇 Suara: mati (M)' : '🔊 Suara: hidup (M)';

  // Rival
  $('rival-portrait').textContent = state.rival.glyph;
  $('rival-portrait').style.background = `radial-gradient(circle at 35% 30%, #fff3d6, ${state.rival.color} 70%)`;
  $('rival-name').textContent = state.rival.name;
  $('rival-title').textContent = state.rival.title;
  hpFill($('rival-hpfill'), $('rival-hptext'), state.rivalFighter);
  $('rival-status').innerHTML = statusSenjaLine(state.rivalFighter);

  // Pemain
  hpFill($('player-hpfill'), $('player-hptext'), state.player);
  $('player-status').innerHTML = statusSenjaLine(state.player);

  // Tangan — bangun ulang hanya bila isinya berubah (supaya animasi tidak mengulang).
  const sig = state.player.hand.map((c) => c.id).join(',') + '|' + state.rivalFighter.hand.length + '|' + state.energy + '|' + state.turn + '|' + state.screen;
  if (sig !== lastHandSig) {
    lastHandSig = sig;
    const rh = $('rival-hand');
    rh.innerHTML = '';
    state.rivalFighter.hand.forEach(() => rh.appendChild(makeSenjaCardElement(null, { faceDown: true })));
    const ph = $('player-hand');
    ph.innerHTML = '';
    state.player.hand.forEach((card, i) => {
      const affordable = state.turn === 'player' && state.screen === 'duel' && card.cost <= state.energy;
      ph.appendChild(makeSenjaCardElement(card, {
        playable: state.turn === 'player' && state.screen === 'duel',
        affordable,
        selected: ui.selectedId === card.id,
      }));
    });
    // Nomor keyboard 1–5 di atas kartu pemain.
    [...ph.children].forEach((el, i) => {
      const tag = document.createElement('div');
      tag.style.cssText = 'position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);background:#2b1a3e;color:#ffd76a;border:1px solid #e8a33d;border-radius:6px;font-size:11px;font-weight:900;padding:1px 7px;z-index:2';
      tag.textContent = String(i + 1);
      el.style.position = 'relative';
      el.appendChild(tag);
    });
  }

  // Dek & tumpukan buang
  $('deck-count').textContent = `${state.deck.length} kartu`;
  $('discard-count').textContent = `${state.discard.length} kartu`;
  const top = state.discard[state.discard.length - 1];
  const ds = $('discard-stack');
  if (top) {
    const suit = SUITS[top.suit];
    ds.innerHTML = `<div class="mini"><span class="g">${suit.glyph}</span><span class="r">${top.kind === 'senja' ? '★' : top.rank} ${cardLabel(top)}</span></div>`;
  } else {
    ds.innerHTML = '';
  }
  const last = state.playedThisTurn[state.playedThisTurn.length - 1] || top;
  const ls = $('lastplayed-stack');
  if (last) {
    const suit = SUITS[last.suit];
    ls.innerHTML = `<div class="mini"><span class="g">${suit.glyph}</span><span class="r">${last.kind === 'senja' ? '★' : last.rank} ${cardLabel(last)}</span></div>`;
    $('lastplayed-count').textContent = cardLabel(last);
  } else {
    ls.innerHTML = '';
    $('lastplayed-count').textContent = '—';
  }

  // Energi
  const pips = $('energy-pips');
  pips.innerHTML = '';
  for (let i = 0; i < CONFIG.energyPerTurn; i++) {
    const pip = document.createElement('span');
    pip.className = 'pip' + (i < state.energy ? ' on' : '');
    pips.appendChild(pip);
  }
  $('energy-label').textContent = `Energi: ${state.energy}/${CONFIG.energyPerTurn}`;
  const endBtn = $('end-turn');
  endBtn.disabled = state.turn !== 'player' || state.screen !== 'duel';

  // Banner & log
  const banner = $('banner');
  banner.textContent = state.banner || '';
  banner.classList.toggle('combo', Boolean(state.banner));
  $('log').textContent = state.log;
  $('turn-line').textContent = state.screen === 'duel'
    ? (state.turn === 'player'
      ? 'Mainkan kartu lalu tekan Akhiri Giliran.'
      : 'Rival sedang berpikir…')
    : '';

  // Kartu terbang (animasi main kartu / shot cover)
  const flying = $('flying');
  flying.innerHTML = '';
  if (ui.flying) {
    flying.appendChild(makeSenjaCardElement(ui.flying.card, {}));
  }

  renderSenjaOverlay(state, ui);
}

function renderSenjaOverlay(state, ui) {
  const key = `${state.screen}|${state.mode}|${state.rivalIndex}|${state.score}`;
  if (key === lastOverlayKey) return;
  lastOverlayKey = key;
  const ov = $('overlay');
  if (state.screen === 'duel') {
    ov.classList.add('hidden');
    ov.innerHTML = '';
    return;
  }
  ov.classList.remove('hidden');
  if (state.screen === 'title') {
    ov.innerHTML = `
      <div class="panel">
        <h1>🌇 KARTU SENJA</h1>
        <div class="sub">Duel kartu di meja senja — lawan lima rival, rangkai kombo, kalahkan Ratu Senja.</div>
        <div class="scope">${SCOPE_LINE}</div>
        <div class="rules">
          <b>Cara main:</b> tiap giliran kamu punya <b>3 energi</b>. Mainkan kartu untuk menyerang, bertahan, atau memulihkan diri.
          <b>🏮 Lampion &gt; 🍃 Daun &gt; 🌊 Ombak &gt; ⭐ Bintang &gt; 🏮</b> — suit yang unggul memberi +50% damage.
          <b>Kombo:</b> kartu suit sama berurutan (rantai), rank sama (pasangan), atau rank berurutan (urutan) memberi bonus.
          Kartu <b>Kuasa Suit</b> (rank 12–13) memicu kekuatan khas tiap suit. Dek 60 kartu dikocok dari seed — habis? Tumpukan buang dikocok ulang.
        </div>
        <div class="modebtns">
          <button type="button" data-mode="cerita">⚔️ Duel Cerita<small>Tangga 5 rival · Ratu Senja di ujung</small></button>
          <button type="button" data-mode="harian">📅 Harian<small>Seed hari ini · satu run</small></button>
          <button type="button" data-mode="tanpaAkhir">♾️ Tanpa Akhir<small>Rival makin kuat · kejar skor</small></button>
        </div>
        <div class="hint">Klik kartu / tekan 1–5 untuk bermain · Enter akhiri giliran · M suara · R mulai ulang · Esc kembali ke sini</div>
      </div>`;
    return;
  }
  if (state.screen === 'win') {
    const ladder = state.mode === 'cerita' ? ladderSenjaHtml(state) : '';
    const nextLabel = state.mode === 'cerita' && state.rivalIndex < CERITA_LADDER.length - 1
      ? `⚔️ Duel Berikutnya: ${CERITA_LADDER[state.rivalIndex + 1].name}`
      : state.mode === 'tanpaAkhir' ? `♾️ Lanjut Lv ${state.endlessLevel + 1}` : '🔁 Main Lagi';
    ov.innerHTML = `
      <div class="panel">
        <h2>🏆 MENANG!</h2>
        <div class="sub">${state.rival.name} kalah. ${state.mode === 'cerita' && state.rivalIndex === CERITA_LADDER.length - 1 ? 'Ratu Senja tumbang — kamu penguasa meja senja!' : 'Meja senja milikmu malam ini.'}</div>
        ${ladder}
        <div class="finalscore">Skor akhir: ${state.score}</div>
        <div class="sub" style="font-size:15px">Kartu dimainkan: ${state.cardsPlayed} · Kombo: ${state.combosFired} · Dek dikocok ulang: ${state.reshuffles}×</div>
        <button class="bigbtn" type="button" data-action="next">${nextLabel}</button>
        <button class="bigbtn ghost" type="button" data-action="title">Kembali ke Judul</button>
      </div>`;
    return;
  }
  if (state.screen === 'lose') {
    ov.innerHTML = `
      <div class="panel">
        <h2>🌑 KALAH</h2>
        <div class="sub">${state.rival.name} menang kali ini. Nyawamu habis di giliran ${state.turnNumber}.</div>
        <div class="finalscore">Skor: ${state.score}</div>
        <div class="sub" style="font-size:15px">Kartu dimainkan: ${state.cardsPlayed} · Kombo: ${state.combosFired}</div>
        <button class="bigbtn" type="button" data-action="retry">🔁 Coba Lagi</button>
        <button class="bigbtn ghost" type="button" data-action="title">Kembali ke Judul</button>
      </div>`;
  }
}

function ladderSenjaHtml(state) {
  const rows = CERITA_LADDER.map((rival, i) => {
    const cls = i < state.rivalIndex ? 'done' : i === state.rivalIndex ? 'now' : '';
    const mark = i < state.rivalIndex ? '✓ ' : i === state.rivalIndex ? '▶ ' : '· ';
    return `<div class="${cls}">${mark}${rival.glyph} ${rival.name}</div>`;
  }).join('');
  return `<div class="ladder">${rows}</div>`;
}
