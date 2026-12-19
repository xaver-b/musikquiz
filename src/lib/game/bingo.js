// Musik-Bingo: 4×4-Karten mit farbigen Kategorien.
import { decadeOf, shuffle } from './deck.js';
import { parseYear } from './scoring.js';

export const BINGO_SIZE = 4;

export const BINGO_CATEGORIES = [
  { id: 'title', label: 'Titel', short: 'T', color: '#ff2bd6' },
  { id: 'artist', label: 'Interpret', short: 'I', color: '#22e6ff' },
  { id: 'year', label: 'Jahr ±2', short: 'J', color: '#ffe14d' },
  { id: 'decade', label: 'Jahrzehnt', short: 'Z', color: '#ff8a3d' },
  { id: 'words', label: 'Erste 5 Wörter', short: 'W', color: '#b6ff3b' },
  { id: 'genre', label: 'Genre', short: 'G', color: '#a774ff' },
];

export const categoryById = Object.fromEntries(BINGO_CATEGORIES.map((c) => [c.id, c]));

/**
 * Erstellt eine Karte: 16 Felder, 4 Kategorien mit je 3 Feldern, 2 mit je 2.
 * Welche Kategorien nur 2 Felder haben, ist zufällig.
 */
export function createCard(rng = Math.random) {
  const cats = shuffle(BINGO_CATEGORIES.map((c) => c.id), rng);
  const fields = [];
  cats.forEach((cat, i) => {
    const n = i < 4 ? 3 : 2;
    for (let k = 0; k < n; k++) fields.push(cat);
  });
  return shuffle(fields, rng).map((cat) => ({ cat, marked: false }));
}

/** Welche Kategorien hat ein Spieler in dieser Runde richtig? */
export function correctCategories(answer, song) {
  const cats = [];
  if (answer.title) cats.push('title');
  if (answer.artist) cats.push('artist');
  const g = parseYear(answer.yearGuess);
  if (g !== null) {
    if (Math.abs(g - song.year) <= 2) cats.push('year');
    if (decadeOf(g) === decadeOf(song.year)) cats.push('decade');
  }
  if (answer.words && song.firstWords) cats.push('words');
  if (answer.genre) cats.push('genre');
  return cats;
}

/**
 * Markiert ein Feld, wenn die Kategorie noch "Guthaben" hat.
 * credits: { [cat]: Anzahl erlaubter Kreuze }
 * Gibt { card, credits, ok } zurück (unverändertes Original bei ok=false).
 */
export function markField(card, index, credits) {
  const field = card[index];
  if (!field || field.marked || !(credits[field.cat] > 0)) {
    return { card, credits, ok: false };
  }
  const next = card.map((f, i) => (i === index ? { ...f, marked: true } : f));
  return { card: next, credits: { ...credits, [field.cat]: credits[field.cat] - 1 }, ok: true };
}

/** Macht ein Kreuz rückgängig und gibt das Guthaben zurück. */
export function unmarkField(card, index, credits) {
  const field = card[index];
  if (!field || !field.marked) return { card, credits, ok: false };
  const next = card.map((f, i) => (i === index ? { ...f, marked: false } : f));
  return { card: next, credits: { ...credits, [field.cat]: (credits[field.cat] || 0) + 1 }, ok: true };
}

/** Kann der Spieler mit seinem Guthaben überhaupt noch ein Feld ankreuzen? */
export function canMarkAny(card, credits) {
  return card.some((f) => !f.marked && credits[f.cat] > 0);
}

/** Alle Gewinnlinien (4 Reihen, 4 Spalten, 2 Diagonalen) als Index-Listen. */
export function winningLines(size = BINGO_SIZE) {
  const lines = [];
  for (let r = 0; r < size; r++) lines.push([...Array(size)].map((_, c) => r * size + c));
  for (let c = 0; c < size; c++) lines.push([...Array(size)].map((_, r) => r * size + c));
  lines.push([...Array(size)].map((_, i) => i * size + i));
  lines.push([...Array(size)].map((_, i) => i * size + (size - 1 - i)));
  return lines;
}

/** Liefert die erste volle Linie oder null. */
export function findBingo(card, size = BINGO_SIZE) {
  for (const line of winningLines(size)) {
    if (line.every((i) => card[i]?.marked)) return line;
  }
  return null;
}
