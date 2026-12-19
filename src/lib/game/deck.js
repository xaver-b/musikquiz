// Songauswahl: Filter, Mischen, Ziehen ohne Wiederholung.

export const GENRES = [
  'Pop',
  'Rock',
  'Schlager',
  'Deutschpop',
  'Hip-Hop',
  'Dance & Elektro',
  'Soul, R&B & Disco',
];

export const LANGUAGES = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'Englisch' },
  { id: 'other', label: 'Andere' },
];

export const DECADES = [1960, 1970, 1980, 1990, 2000, 2010, 2020];

export function decadeOf(year) {
  return Math.floor(year / 10) * 10;
}

export function decadeLabel(decade) {
  if (decade < 2000) return `${String(decade).slice(2)}er`;
  return `${decade}er`;
}

/** Kleiner, deterministischer Zufallsgenerator (für Tests und wiederholbare Spiele). */
export function makeRng(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Filtert Songs. Leere oder fehlende Filterlisten bedeuten "alles".
 * filters: { decades: number[], genres: string[], languages: string[] }
 */
export function filterSongs(songs, filters = {}) {
  const { decades = [], genres = [], languages = [] } = filters;
  return songs.filter((s) => {
    if (!Number.isInteger(s.year)) return false;
    if (decades.length) {
      // Alles vor 1960 zählt zu den 60ern, damit nichts verloren geht
      const d = Math.max(decadeOf(s.year), DECADES[0]);
      if (!decades.includes(d)) return false;
    }
    if (genres.length && !genres.includes(s.genre)) return false;
    if (languages.length) {
      const lang = ['de', 'en'].includes(s.language) ? s.language : 'other';
      if (!languages.includes(lang)) return false;
    }
    return true;
  });
}

/** Erzeugt einen gemischten Stapel aus Song-IDs (jede ID genau einmal). */
export function createDeck(songs, rng = Math.random) {
  const ids = [...new Set(songs.map((s) => s.id))];
  return shuffle(ids, rng);
}

/**
 * Zieht die nächste Song-ID, die noch nicht gespielt wurde.
 * deck und played werden nicht verändert; zurück kommt { id, deck }.
 */
export function drawNext(deck, played = []) {
  const playedSet = new Set(played);
  const rest = deck.filter((id) => !playedSet.has(id));
  if (!rest.length) return { id: null, deck: [] };
  return { id: rest[0], deck: rest.slice(1) };
}
