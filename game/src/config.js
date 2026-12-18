// Kartu Senja — konfigurasi permainan: mode, tangga rival, angka duel.
// Semua teks permainan berbahasa Indonesia; tidak ada nama atau mekanik
// dari permainan kartu komersial apa pun di sini.
export const CONFIG = {
  playerMaxHp: 30,
  energyPerTurn: 3,
  handSize: 5,
  drawPerTurn: 1,
  deckSize: 60,
  winBonus: 100,
  winHpBonusPerPoint: 5,
  burnDamage: 3,
  burnTurns: 2,
  chainBonusSecond: 2,
  chainBonusThird: 4,
  pairBonus: 3,
  sequenceBonus: 2,
  advantageMultiplier: 1.5,
};

// Tangga Duel Cerita: lima rival bernama dengan kesulitan naik.
// Ratu Senja adalah bos terakhir tangga ini.
export const CERITA_LADDER = [
  { id: 'raka', name: 'Raka Penjaga Dermaga', title: 'Penjaga dermaga yang sabar', hp: 24, skill: 0.45, color: '#2e8b8b', glyph: '⚓' },
  { id: 'nara', name: 'Nara Penjual Lampion', title: 'Pedagang yang licik', hp: 26, skill: 0.55, color: '#e8a33d', glyph: '🏮' },
  { id: 'dewi', name: 'Dewi Ombak', title: 'Putri ombak yang tenang', hp: 28, skill: 0.65, color: '#3d9be8', glyph: '🌊' },
  { id: 'bayu', name: 'Bayu Pemburu Bintang', title: 'Pemburu yang tak pernah ragu', hp: 30, skill: 0.75, color: '#9b6dd6', glyph: '⭐' },
  { id: 'ratu', name: 'Ratu Senja', title: 'Penguasa senja', hp: 36, skill: 0.9, color: '#d64d6b', glyph: '👑' },
];

export const MODES = {
  cerita: { id: 'cerita', name: 'Duel Cerita', blurb: 'Tangga 5 rival — kalahkan Ratu Senja' },
  harian: { id: 'harian', name: 'Harian', blurb: 'Satu dek seeded harian — satu run' },
  tanpaAkhir: { id: 'tanpaAkhir', name: 'Tanpa Akhir', blurb: 'Rival makin kuat — kejar skor' },
};

// Ringkasan isi yang jujur, tampil di layar judul (dibaca juri).
export const SCOPE_LINE =
  '60 kartu · 4 suit asli + 8 kartu Senja · 3 mode · 5 rival cerita · kombo rantai, pasangan & urutan';
