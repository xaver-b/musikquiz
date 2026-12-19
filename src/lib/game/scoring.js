// Punkte-Logik für Stopp-Modus und Schnell-Modus.

export const DEFAULT_POINTS = { title: 3, artist: 3, words: 3 };

// Abstand zum richtigen Jahr → Punkte
export const YEAR_TABLE = [
  { maxDiff: 0, points: 6, label: 'exakt' },
  { maxDiff: 1, points: 5, label: '±1 Jahr' },
  { maxDiff: 3, points: 4, label: '±2–3 Jahre' },
  { maxDiff: 5, points: 3, label: '±4–5 Jahre' },
  { maxDiff: 10, points: 2, label: '±6–10 Jahre' },
  { maxDiff: 15, points: 1, label: '±11–15 Jahre' },
];

/** Wandelt eine Eingabe (Zahl oder Text) in ein Jahr um, sonst null. */
export function parseYear(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n) || !Number.isInteger(n)) return null;
  // Zweistellige Eingaben: "85" → 1985, "05" → 2005
  if (n >= 0 && n < 100) {
    const s = String(value).trim();
    if (s.length <= 2) return n <= 30 ? 2000 + n : 1900 + n;
  }
  if (n < 1900 || n > 2100) return null;
  return n;
}

/** Punkte für die Jahresschätzung. */
export function yearPoints(guess, actual) {
  const g = parseYear(guess);
  if (g === null || !Number.isInteger(actual)) return 0;
  const diff = Math.abs(g - actual);
  for (const row of YEAR_TABLE) if (diff <= row.maxDiff) return row.points;
  return 0;
}

/**
 * Punkte eines Spielers für einen Song.
 * answer: { title: bool, artist: bool, words: bool, yearGuess: number|string|null }
 * song: { year, firstWords }
 * Gibt die Einzelpunkte und die Summe zurück.
 */
export function scoreAnswer(answer, song, points = DEFAULT_POINTS) {
  const p = { ...DEFAULT_POINTS, ...points };
  const hasWords = !!(song.firstWords && song.firstWords.trim());
  const parts = {
    title: answer.title ? p.title : 0,
    artist: answer.artist ? p.artist : 0,
    words: hasWords && answer.words ? p.words : 0,
    year: yearPoints(answer.yearGuess, song.year),
  };
  return { ...parts, total: parts.title + parts.artist + parts.words + parts.year };
}

/** Maximal erreichbare Punkte für einen Song. */
export function maxPoints(song, points = DEFAULT_POINTS) {
  const p = { ...DEFAULT_POINTS, ...points };
  const hasWords = !!(song.firstWords && song.firstWords.trim());
  return p.title + p.artist + (hasWords ? p.words : 0) + YEAR_TABLE[0].points;
}

/**
 * Rangliste mit gleichen Plätzen bei Gleichstand (1, 2, 2, 4 …).
 * players: [{ id, name, score }]
 */
export function ranking(players) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  let lastScore = null;
  let lastPlace = 0;
  return sorted.map((pl, i) => {
    const place = pl.score === lastScore ? lastPlace : i + 1;
    lastScore = pl.score;
    lastPlace = place;
    return { ...pl, place };
  });
}

/** "1 Punkt", "3 Punkte" … für die Einheiten der Modi. */
export function unitLabel(mode, n) {
  const one = n === 1;
  if (mode === 'bingo') return one ? 'Kreuz' : 'Kreuze';
  if (mode === 'zeitleiste') return one ? 'Karte' : 'Karten';
  return one ? 'Punkt' : 'Punkte';
}
