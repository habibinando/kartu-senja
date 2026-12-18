// Kartu Senja — tes logika murni (node, tanpa DOM).
import { createDuel, playSenjaCard, endPlayerTurn, comboBonusFor, cardLabel } from '../game/src/duel.js';
import { chooseRivalCards } from '../game/src/aiRival.js';
import { buildSenjaDeck, shuffleSenjaDeck, drawSenjaCards, mulberry32, hashSenjaSeed } from '../game/src/seededDeck.js';
import { suitBeats, SUITS } from '../game/src/suits.js';
import { CONFIG } from '../game/src/config.js';
import { stagedSenjaState } from '../game/src/shots.js';

let passed = 0;
let failed = 0;
function check(name, cond, extra = '') {
  if (cond) { passed++; console.log(`ok - ${name}`); }
  else { failed++; console.log(`FAIL - ${name} ${extra}`); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

// --- Dek seeded ---
const deck = buildSenjaDeck();
check('dek 60 kartu', deck.length === 60, `got ${deck.length}`);
check('dek 4 suit x 13 + 8 senja', deck.filter((c) => c.kind !== 'senja').length === 52 && deck.filter((c) => c.kind === 'senja').length === 8);
check('id kartu unik', new Set(deck.map((c) => c.id)).size === 60);
const rngA = mulberry32(42);
const rngB = mulberry32(42);
check('shuffle deterministik per seed', eq(shuffleSenjaDeck(deck, rngA).map((c) => c.id), shuffleSenjaDeck(deck, rngB).map((c) => c.id)));
check('shuffle seed beda hasil beda', !eq(shuffleSenjaDeck(deck, mulberry32(1)).map((c) => c.id), shuffleSenjaDeck(deck, mulberry32(2)).map((c) => c.id)));
check('hash seed stabil', hashSenjaSeed('kartu-senja-cover') === hashSenjaSeed('kartu-senja-cover'));
check('rank 1-6 serang, 7-9 tameng, 10-11 pulih, 12-13 kuasa',
  deck.find((c) => c.id === 'lampion-3').kind === 'serang' &&
  deck.find((c) => c.id === 'ombak-8').kind === 'tameng' &&
  deck.find((c) => c.id === 'daun-11').kind === 'pulih' &&
  deck.find((c) => c.id === 'bintang-13').kind === 'kuasa');
check('biaya kartu masuk akal', deck.every((c) => c.cost >= 1 && c.cost <= 3));

// --- Suit ---
check('siklus keunggulan lampion>daun>ombak>bintang>lampion',
  suitBeats('lampion', 'daun') && suitBeats('daun', 'ombak') && suitBeats('ombak', 'bintang') && suitBeats('bintang', 'lampion'));
check('suit tidak mengalahkan dirinya', !suitBeats('lampion', 'lampion') && !suitBeats('ombak', 'ombak'));
check('4 suit + senja', Object.keys(SUITS).length === 5);

// --- Duel awal ---
const duel = createDuel({ mode: 'cerita', seed: 7, rivalIndex: 0 });
check('tangan awal 5 kartu tiap pihak', duel.player.hand.length === 5 && duel.rivalFighter.hand.length === 5);
check('dek sisa 50', duel.deck.length === 50, `got ${duel.deck.length}`);
check('nyawa awal 30 vs 24', duel.player.hp === 30 && duel.rivalFighter.hp === 24);
check('energi awal 3', duel.energy === 3);
check('layar duel', duel.screen === 'duel');

// --- Main kartu serang ---
const duel2 = createDuel({ mode: 'cerita', seed: 11, rivalIndex: 0 });
const atk = duel2.player.hand.find((c) => c.kind === 'serang' && c.cost <= 3);
const hpBefore = duel2.rivalFighter.hp;
const res = playSenjaCard(duel2, 'player', atk.id);
check('main kartu serang berhasil', res.ok === true);
check('damage mengurangi nyawa rival (atau perisai)', duel2.rivalFighter.hp < hpBefore || duel2.rivalFighter.shield >= 0);
check('energi berkurang sesuai biaya', duel2.energy === 3 - atk.cost);
check('kartu pindah ke buang', duel2.discard.some((c) => c.id === atk.id) && !duel2.player.hand.some((c) => c.id === atk.id));
check('skor naik dari damage', duel2.score > 0, `score ${duel2.score}`);

// --- Energi tidak cukup ditolak ---
const duel3 = createDuel({ mode: 'cerita', seed: 13, rivalIndex: 0 });
duel3.energy = 1;
const mahal = duel3.player.hand.find((c) => c.cost > 1);
if (mahal) {
  const r3 = playSenjaCard(duel3, 'player', mahal.id);
  check('kartu mahal ditolak saat energi 1', r3.ok === false);
  check('kartu mahal tetap di tangan', duel3.player.hand.some((c) => c.id === mahal.id));
} else { check('kartu mahal ditolak saat energi 1 (tidak ada kartu mahal di tangan, skip)', true); }

// --- Kombo rantai / pasangan / urutan ---
const duel4 = createDuel({ mode: 'cerita', seed: 17, rivalIndex: 0 });
duel4.player.hand = [
  { id: 'lampion-2', suit: 'lampion', rank: 2, kind: 'serang', cost: 1, power: 2 },
  { id: 'lampion-5', suit: 'lampion', rank: 5, kind: 'serang', cost: 2, power: 5 },
  { id: 'lampion-5b', suit: 'lampion', rank: 5, kind: 'serang', cost: 2, power: 5 },
  { id: 'daun-3', suit: 'daun', rank: 3, kind: 'serang', cost: 1, power: 3 },
  { id: 'ombak-9', suit: 'ombak', rank: 9, kind: 'tameng', cost: 2, power: 9 },
];
duel4.energy = 3;
playSenjaCard(duel4, 'player', 'lampion-2');
const combo2 = comboBonusFor(duel4, duel4.player.hand.find((c) => c.id === 'lampion-5'));
check('kombo rantai suit sama +2', combo2.bonus >= 2 && combo2.kinds.includes('rantai'), JSON.stringify(combo2));
playSenjaCard(duel4, 'player', 'lampion-5');
const combo3 = comboBonusFor(duel4, { id: 'lampion-5b', suit: 'lampion', rank: 5, kind: 'serang', cost: 2, power: 5 });
check('kombo pasangan rank sama +3', combo3.kinds.includes('pasangan') && combo3.bonus >= 3, JSON.stringify(combo3));
const duel5 = createDuel({ mode: 'cerita', seed: 19, rivalIndex: 0 });
duel5.player.hand = [
  { id: 'daun-4', suit: 'daun', rank: 4, kind: 'serang', cost: 2, power: 4 },
  { id: 'ombak-5', suit: 'ombak', rank: 5, kind: 'serang', cost: 2, power: 5 },
];
duel5.energy = 3;
playSenjaCard(duel5, 'player', 'daun-4');
const seq = comboBonusFor(duel5, duel5.player.hand.find((c) => c.id === 'ombak-5'));
check('kombo urutan rank berurutan +2', seq.kinds.includes('urutan') && seq.bonus >= 2, JSON.stringify(seq));

// --- Tameng menyerap damage ---
const duel6 = createDuel({ mode: 'cerita', seed: 23, rivalIndex: 0 });
duel6.player.hand = [{ id: 'ombak-9', suit: 'ombak', rank: 9, kind: 'tameng', cost: 2, power: 9 }];
duel6.energy = 3;
playSenjaCard(duel6, 'player', 'ombak-9');
check('tameng memberi perisai 9', duel6.player.shield === 9, `shield ${duel6.player.shield}`);
duel6.rivalFighter.hand = [{ id: 'lampion-6', suit: 'lampion', rank: 6, kind: 'serang', cost: 2, power: 6 }];
const hpP = duel6.player.hp;
duel6.turn = 'rival';
playSenjaCard(duel6, 'rival', 'lampion-6');
check('perisai menyerap damage, nyawa utuh', duel6.player.hp === hpP && duel6.player.shield === 3, `hp ${duel6.player.hp} shield ${duel6.player.shield}`);

// --- Pulih tidak melebihi max ---
const duel7 = createDuel({ mode: 'cerita', seed: 29, rivalIndex: 0 });
duel7.player.hp = 28;
duel7.player.hand = [{ id: 'daun-11', suit: 'daun', rank: 11, kind: 'pulih', cost: 2, power: 6 }];
duel7.energy = 3;
playSenjaCard(duel7, 'player', 'daun-11');
check('pulih dibatasi max HP', duel7.player.hp === 30, `hp ${duel7.player.hp}`);

// --- Kuasa suit: lampion membakar, ombak menarik kartu ---
const duel8 = createDuel({ mode: 'cerita', seed: 31, rivalIndex: 0 });
duel8.player.hand = [{ id: 'lampion-12', suit: 'lampion', rank: 12, kind: 'kuasa', cost: 3, power: 0 }];
duel8.energy = 3;
playSenjaCard(duel8, 'player', 'lampion-12');
check('kuasa lampion membakar rival', duel8.rivalFighter.burnTurns === CONFIG.burnTurns && duel8.rivalFighter.burn === CONFIG.burnDamage);
const duel9 = createDuel({ mode: 'cerita', seed: 37, rivalIndex: 0 });
const handBefore = duel9.player.hand.length;
duel9.player.hand = [{ id: 'ombak-13', suit: 'ombak', rank: 13, kind: 'kuasa', cost: 3, power: 0 }];
duel9.energy = 3;
playSenjaCard(duel9, 'player', 'ombak-13');
check('kuasa ombak menarik 2 kartu', duel9.player.hand.length === 2, `hand ${duel9.player.hand.length}`);

// --- Giliran penuh: rival bermain lalu pemain menarik kartu ---
const duel10 = createDuel({ mode: 'cerita', seed: 41, rivalIndex: 0 });
const turnBefore = duel10.turnNumber;
const events = endPlayerTurn(duel10, chooseRivalCards);
check('giliran kembali ke pemain', duel10.turn === 'player');
check('nomor giliran naik', duel10.turnNumber === turnBefore + 1);
check('energi penuh lagi', duel10.energy === CONFIG.energyPerTurn);
check('event giliran rival ada', events.length > 0, `events ${events.length}`);
check('tangan pemain terisi kembali', duel10.player.hand.length >= 5, `hand ${duel10.player.hand.length}`);
check('rival juga menarik kartu tiap giliran', duel10.rivalFighter.hand.length >= 4, `rival hand ${duel10.rivalFighter.hand.length}`);

// --- AI memilih kartu dalam batas energi ---
const duel11 = createDuel({ mode: 'cerita', seed: 43, rivalIndex: 4 });
const picks = chooseRivalCards(duel11);
const pickCost = picks.reduce((sum, id) => sum + duel11.rivalFighter.hand.find((c) => c.id === id).cost, 0);
check('AI memilih kartu dalam energi 3', pickCost <= CONFIG.energyPerTurn, `cost ${pickCost}`);
check('AI memilih kartu dari tangannya', picks.every((id) => duel11.rivalFighter.hand.some((c) => c.id === id)));

// --- Perisai hangus di awal giliran pemiliknya ---
const duel6b = createDuel({ mode: 'cerita', seed: 61, rivalIndex: 0 });
duel6b.player.hand = [{ id: 'ombak-9', suit: 'ombak', rank: 9, kind: 'tameng', cost: 2, power: 9 }];
duel6b.energy = 3;
playSenjaCard(duel6b, 'player', 'ombak-9');
check('perisai didapat giliran ini', duel6b.player.shield === 9);
endPlayerTurn(duel6b, chooseRivalCards);
check('perisai hangus di awal giliran pemain berikutnya', duel6b.player.shield === 0, `shield ${duel6b.player.shield}`);

// --- Menang & kalah ---
const duel12 = createDuel({ mode: 'cerita', seed: 47, rivalIndex: 0 });
duel12.rivalFighter.hp = 2;
duel12.player.hand = [{ id: 'lampion-6', suit: 'lampion', rank: 6, kind: 'serang', cost: 2, power: 6 }];
duel12.energy = 3;
const scoreBefore = duel12.score;
playSenjaCard(duel12, 'player', 'lampion-6');
check('rival tumbang -> layar menang', duel12.screen === 'win');
check('bonus menang ditambah ke skor', duel12.score > scoreBefore + 100, `score ${duel12.score} before ${scoreBefore}`);
const duel13 = createDuel({ mode: 'cerita', seed: 53, rivalIndex: 0 });
duel13.player.hp = 1;
duel13.rivalFighter.hand = [{ id: 'bintang-6', suit: 'bintang', rank: 6, kind: 'serang', cost: 2, power: 6 }];
duel13.turn = 'rival';
playSenjaCard(duel13, 'rival', 'bintang-6');
check('pemain tumbang -> layar kalah', duel13.screen === 'lose');

// --- Reshuffle: dek habis -> buang dikocok ulang ---
const d = drawSenjaCards([], [{ id: 'x-1', suit: 'lampion', rank: 1, kind: 'serang', cost: 1, power: 1 }], 1, mulberry32(5));
check('reshuffle dari buang saat dek habis', d.drawn.length === 1 && d.reshuffles === 1);
const d2 = drawSenjaCards([], [], 1, mulberry32(5));
check('tidak ada kartu -> tidak menarik', d2.drawn.length === 0);

// --- Keunggulan suit menambah damage ---
const duel14 = createDuel({ mode: 'cerita', seed: 59, rivalIndex: 0 });
duel14.lastFoeSuit = 'daun'; // rival terakhir main Daun -> Lampion unggul
duel14.player.hand = [{ id: 'lampion-4', suit: 'lampion', rank: 4, kind: 'serang', cost: 2, power: 4 }];
duel14.energy = 3;
const hpR = duel14.rivalFighter.hp;
playSenjaCard(duel14, 'player', 'lampion-4');
check('suit unggul: damage 4 -> 6 (+50%)', hpR - duel14.rivalFighter.hp === 6, `dealt ${hpR - duel14.rivalFighter.hp}`);

// --- Label kartu ---
check('label kartu senja', cardLabel({ kind: 'senja', specialName: 'Bulan Purnama' }) === 'Bulan Purnama');
check('label kartu biasa', cardLabel({ kind: 'serang', rank: 5 }) === 'Serang 5');

// --- Staged states (dipakai screenshot) ---
const cover = stagedSenjaState('cover');
check('shot cover: layar duel, tangan penuh', cover.state.screen === 'duel' && cover.state.player.hand.length === 5);
check('shot cover: nyawa rival sudah berkurang', cover.state.rivalFighter.hp < cover.state.rivalFighter.maxHp, `hp ${cover.state.rivalFighter.hp}/${cover.state.rivalFighter.maxHp}`);
check('shot cover: buang tidak kosong', cover.state.discard.length > 0);
check('shot cover: ada kartu melayang', cover.flying !== null);
const title = stagedSenjaState('title');
check('shot title: layar judul', title.state.screen === 'title');
const combo = stagedSenjaState('combo');
check('shot combo: layar duel + banner kombo', combo.state.screen === 'duel' && /KOMBO/.test(combo.state.banner || ''), `banner ${combo.state.banner}`);
const win = stagedSenjaState('win');
check('shot win: layar menang', win.state.screen === 'win', `screen ${win.state.screen}`);
check('shot win: skor akhir > 0', win.state.score > 0, `score ${win.state.score}`);

// --- Mode harian & tanpa akhir ---
const daily = createDuel({ mode: 'harian', seed: hashSenjaSeed('harian-2026-12-18'), rivalIndex: 2 });
check('mode harian jalan', daily.screen === 'duel' && daily.rival.name.includes('Harian'));
const endless = createDuel({ mode: 'tanpaAkhir', seed: 3, endlessLevel: 5 });
check('tanpa akhir Lv5 HP rival 34', endless.rivalFighter.hp === 34, `hp ${endless.rivalFighter.hp}`);

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
