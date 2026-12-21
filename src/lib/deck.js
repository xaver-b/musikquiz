// Zieh-Logik: zufällig, ohne Wiederholung, mit Neu-Mischen. Rein und testbar.

export function decadeOf(year) {
  return Math.floor(year / 10) * 10;
}

export function decadeLabel(decade) {
  if (decade < 2000) return `${String(decade).slice(2)}er`;
  return `${decade}er`;
}

/**
 * Zieht eine zufällige ID, die noch nicht in `played` steht.
 * Sind alle gespielt, wird neu gemischt (played beginnt von vorn) und reshuffled=true gemeldet.
 * Zurück: { id, played, reshuffled } mit neuer played-Liste (Eingabe bleibt unverändert).
 */
export function drawRandom(allIds, played = [], rng = Math.random) {
  if (!allIds.length) return { id: null, played: [], reshuffled: false };
  const all = new Set(allIds);
  // Gespielte Songs außerhalb der aktuellen Auswahl bleiben gemerkt (für andere Filter).
  const outside = played.filter((id) => !all.has(id));
  let done = new Set(played.filter((id) => all.has(id)));
  let reshuffled = false;
  if (done.size >= all.size) {
    done = new Set();
    reshuffled = true;
  }
  const rest = allIds.filter((id) => !done.has(id));
  const id = rest[Math.floor(rng() * rest.length)];
  return { id, played: [...outside, ...done, id], reshuffled };
}

// --- Auswahl: Jahrzehnte, Genres, Sprache ---
export const DECADES = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];
export const GENRES = ['Pop', 'Rock', 'Deutschpop', 'Schlager', 'Hip-Hop', 'Dance & Elektro', 'Soul, R&B & Disco'];
export const LANGS = [
  { id: 'de', label: 'Deutsch' },
  { id: 'en', label: 'Englisch' },
  { id: 'other', label: 'Andere' },
];
export const EMPTY_FILTER = { decades: [], genres: [], langs: [] };

/** Leere Liste in einer Kategorie heißt „alle“. */
export function matchesFilter(song, f = EMPTY_FILTER) {
  if (f.decades?.length && !f.decades.includes(decadeOf(song.year))) return false;
  if (f.genres?.length && !f.genres.includes(song.genre)) return false;
  if (f.langs?.length && !f.langs.includes(song.language)) return false;
  return true;
}

export function filterSongs(songs, f) {
  return songs.filter((s) => matchesFilter(s, f));
}

// --- dünne localStorage-Hülle ---
const K_PLAYED = 'mq.played';
const K_SNIPPET = 'mq.snippet';
const K_FILTER = 'mq.filter';

export function loadFilter() {
  try {
    const v = JSON.parse(localStorage.getItem(K_FILTER)) || {};
    const list = (x, ok) => (Array.isArray(x) ? x.filter((y) => ok.includes(y)) : []);
    return {
      decades: list(v.decades, DECADES),
      genres: list(v.genres, GENRES),
      langs: list(v.langs, LANGS.map((l) => l.id)),
    };
  } catch {
    return { ...EMPTY_FILTER };
  }
}

export function saveFilter(f) {
  try {
    localStorage.setItem(K_FILTER, JSON.stringify(f));
  } catch {
    /* egal */
  }
}

export function loadPlayed() {
  try {
    const v = JSON.parse(localStorage.getItem(K_PLAYED));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function savePlayed(list) {
  try {
    localStorage.setItem(K_PLAYED, JSON.stringify(list));
  } catch {
    /* Speicher voll oder gesperrt: egal */
  }
}

export function resetPlayed() {
  savePlayed([]);
}

export const SNIPPETS = [10, 15, 20, 30, 0];

export function loadSnippet() {
  const n = Number(localStorage.getItem(K_SNIPPET));
  return localStorage.getItem(K_SNIPPET) !== null && SNIPPETS.includes(n) ? n : 15;
}

export function saveSnippet(n) {
  try {
    localStorage.setItem(K_SNIPPET, String(n));
  } catch {
    /* egal */
  }
}
