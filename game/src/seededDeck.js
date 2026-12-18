// Kartu Senja — dek seeded: 60 kartu dari satu seed, bisa dibuat ulang.
// 4 suit × 13 rank (52) + 8 kartu Senja istimewa. RNG mulberry32 murni,
// tanpa Math.random, supaya deck harian dan shot staged deterministik.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextSenjaRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSenjaSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Jenis kartu dari rank: 1–6 Serang, 7–9 Tameng, 10–11 Pulih, 12–13 Kuasa Suit.
export function kindForRank(rank) {
  if (rank <= 6) return 'serang';
  if (rank <= 9) return 'tameng';
  if (rank <= 11) return 'pulih';
  return 'kuasa';
}

export function costForCard(card) {
  if (card.kind === 'senja') return 3;
  if (card.kind === 'serang') return card.rank <= 3 ? 1 : 2;
  if (card.kind === 'tameng') return card.rank === 7 ? 1 : 2;
  if (card.kind === 'pulih') return 2;
  return 3; // kuasa
}

export function powerForCard(card) {
  if (card.kind === 'serang') return card.rank;
  if (card.kind === 'tameng') return card.rank;
  if (card.kind === 'pulih') return card.rank - 5;
  return 0;
}

const SENJA_SPECIALS = [
  { name: 'Matahari Terbenam', blurb: 'Serang 8, bakar lawan' },
  { name: 'Matahari Terbenam', blurb: 'Serang 8, bakar lawan' },
  { name: 'Bulan Purnama', blurb: 'Pulih 8' },
  { name: 'Bulan Purnama', blurb: 'Pulih 8' },
  { name: 'Angin Senja', blurb: 'Tarik 2 kartu' },
  { name: 'Angin Senja', blurb: 'Tarik 2 kartu' },
  { name: 'Api Lampion', blurb: 'Serang 6 + bakar' },
  { name: 'Api Lampion', blurb: 'Serang 6 + bakar' },
];

export function buildSenjaDeck() {
  const deck = [];
  const suits = ['lampion', 'ombak', 'daun', 'bintang'];
  for (const suit of suits) {
    for (let rank = 1; rank <= 13; rank++) {
      const kind = kindForRank(rank);
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        kind,
        cost: costForCard({ kind, rank }),
        power: powerForCard({ kind, rank }),
      });
    }
  }
  SENJA_SPECIALS.forEach((special, i) => {
    deck.push({
      id: `senja-${i}`,
      suit: 'senja',
      rank: 0,
      kind: 'senja',
      cost: 3,
      power: special.name.includes('Terbenam') ? 8 : special.name.includes('Purnama') ? 8 : 6,
      specialName: special.name,
      specialBlurb: special.blurb,
    });
  });
  return deck;
}

export function shuffleSenjaDeck(deck, rng) {
  const shuffled = deck.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Ambil n kartu dari deck; bila deck habis, kocok ulang discard menjadi deck.
// Mengembalikan { drawn, deck, discard, reshuffles }.
export function drawSenjaCards(deck, discard, n, rng) {
  const drawn = [];
  let currentDeck = deck.slice();
  let currentDiscard = discard.slice();
  let reshuffles = 0;
  while (drawn.length < n) {
    if (currentDeck.length === 0) {
      if (currentDiscard.length === 0) break;
      currentDeck = shuffleSenjaDeck(currentDiscard, rng);
      currentDiscard = [];
      reshuffles++;
    }
    drawn.push(currentDeck.pop());
  }
  return { drawn, deck: currentDeck, discard: currentDiscard, reshuffles };
}
