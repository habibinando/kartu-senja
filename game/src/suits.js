// Kartu Senja — empat suit asli + suit Senja untuk kartu istimewa.
// Suit dibedakan oleh WARNA dan BENTUK (glyph), bukan oleh teks saja,
// supaya terbaca di thumbnail kecil. Tidak ada Hearts/Spades/Clubs/Diamonds.
export const SUITS = {
  lampion: { id: 'lampion', name: 'Lampion', glyph: '🏮', color: '#e8a33d', dark: '#8a5a12', bg: '#fff3d6' },
  ombak: { id: 'ombak', name: 'Ombak', glyph: '🌊', color: '#3d9be8', dark: '#14507f', bg: '#d6ecff' },
  daun: { id: 'daun', name: 'Daun', glyph: '🍃', color: '#4da34d', dark: '#1f5c1f', bg: '#dcf2dc' },
  bintang: { id: 'bintang', name: 'Bintang', glyph: '⭐', color: '#9b6dd6', dark: '#4d2a7d', bg: '#eadcff' },
  senja: { id: 'senja', name: 'Senja', glyph: '🌇', color: '#d64d6b', dark: '#7d1f33', bg: '#ffdce4' },
};

// Siklus keunggulan: Lampion membakar Daun, Daun menahan Ombak,
// Ombak memadamkan Bintang, Bintang mengalahkan Lampion.
// Serangan yang suit-nya mengungguli suit kartu terakhir lawan: +50% damage.
export const ADVANTAGE_CYCLE = {
  lampion: 'daun',
  daun: 'ombak',
  ombak: 'bintang',
  bintang: 'lampion',
};

export function suitBeats(attackerSuit, defenderSuit) {
  return ADVANTAGE_CYCLE[attackerSuit] === defenderSuit;
}

export function suitOf(card) {
  return SUITS[card.suit];
}

// Nama kartu kuasa (rank 12–13) per suit — kekuatan khas tiap suit.
export const SUIT_POWER_NAMES = {
  lampion: 'Api Lampion',
  ombak: 'Gelombang Besar',
  daun: 'Akar Penjaga',
  bintang: 'Cahaya Kembar',
};

export const SUIT_POWER_BLURBS = {
  lampion: 'Bakar 3 + 3 selama 2 giliran',
  ombak: 'Tarik 2 kartu',
  daun: 'Perisai 6 + Pulih 3',
  bintang: 'Serangan berikut 2× lipat',
};
