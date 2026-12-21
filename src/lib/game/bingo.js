// Musik-Bingo: Kugel drehen → Kategorie → Song hören → richtig? → Feld in der Farbe ankreuzen.
// 5×5-Karten, 5 Kategorien pro Stufe, jede Farbe 5-mal.
import { decadeOf, decadeLabel, shuffle } from './deck.js';

export const BINGO_SIZE = 5;

const GREEN = '#4ee06a';
const PINK = '#ff3fb4';
const YELLOW = '#ffe14d';
const PURPLE = '#a774ff';
const BLUE = '#3fd3ff';

// Reihenfolge = Reihenfolge auf der Kugel. Farben passen zu klassischen Bingo-Karten mit 5 Farben.
export const BINGO_LEVELS = {
  leicht: {
    label: 'Leicht',
    categories: [
      { id: 'act', label: 'Band oder Solo', short: 'Band / Solo', icon: '🎤', color: GREEN },
      { id: 'before2000', label: 'Vor 2000?', short: 'Vor 2000?', icon: '⏳', color: PINK },
      { id: 'year4', label: 'Jahr ±4', short: '±4 Jahre', icon: '4', color: YELLOW },
      { id: 'decade', label: 'Jahrzehnt', short: 'Jahr\u00adzehnt', icon: '📅', color: PURPLE },
      { id: 'year2', label: 'Jahr ±2', short: '±2 Jahre', icon: '2', color: BLUE },
    ],
  },
  schwer: {
    label: 'Schwer',
    categories: [
      { id: 'title', label: 'Titel', short: 'Titel', icon: '♫', color: GREEN },
      { id: 'yearExact', label: 'Genaues Jahr', short: 'Genaues Jahr', icon: '◎', color: PINK },
      { id: 'artist', label: 'Interpret', short: 'Inter\u00adpret', icon: '🎙', color: YELLOW },
      { id: 'decade', label: 'Jahrzehnt', short: 'Jahr\u00adzehnt', icon: '📅', color: PURPLE },
      { id: 'year3', label: 'Jahr ±3', short: '±3 Jahre', icon: '3', color: BLUE },
    ],
  },
};

export const categoryById = Object.fromEntries(
  Object.values(BINGO_LEVELS).flatMap((l) => l.categories.map((c) => [c.id, c])),
);

export function levelCategories(level = 'leicht') {
  return (BINGO_LEVELS[level] || BINGO_LEVELS.leicht).categories;
}

/** Karte: 25 Felder, jede der 5 Kategorien genau 5-mal, zufällig verteilt. */
export function createCard(level = 'leicht', rng = Math.random) {
  const fields = [];
  for (const c of levelCategories(level)) for (let k = 0; k < BINGO_SIZE; k++) fields.push(c.id);
  return shuffle(fields, rng).map((cat) => ({ cat, marked: false }));
}

/** Zufällige Kategorie der Stufe (die "Kugel"). Gibt Index und Kategorie zurück. */
export function spinCategory(level = 'leicht', rng = Math.random) {
  const cats = levelCategories(level);
  const index = Math.floor(rng() * cats.length);
  return { index, category: cats[index] };
}

const ACT_LABEL = { band: 'Band', solo: 'Solokünstler/in', duett: 'Duett (zwei Solokünstler)' };

/** Die richtige Antwort zur Kategorie, so wie sie beim Aufdecken groß angezeigt wird. */
export function categoryAnswer(catId, song) {
  const y = song.year;
  switch (catId) {
    case 'act':
      return ACT_LABEL[song.act] || '–';
    case 'before2000':
      return y < 2000 ? `Ja (${y})` : `Nein (${y})`;
    case 'year4':
      return `${y - 4} – ${y + 4}`;
    case 'year3':
      return `${y - 3} – ${y + 3}`;
    case 'year2':
      return `${y - 2} – ${y + 2}`;
    case 'yearExact':
      return String(y);
    case 'decade':
      return decadeLabel(decadeOf(y));
    case 'title':
      return song.title;
    case 'artist':
      return song.artist;
    default:
      return '';
  }
}

/**
 * Markiert ein Feld, wenn die Kategorie noch "Guthaben" hat.
 * credits: { [cat]: Anzahl erlaubter Kreuze }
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

export function canMarkAny(card, credits) {
  return card.some((f) => !f.marked && credits[f.cat] > 0);
}

/** Alle Gewinnlinien (Reihen, Spalten, 2 Diagonalen). */
export function winningLines(size = BINGO_SIZE) {
  const lines = [];
  for (let r = 0; r < size; r++) lines.push([...Array(size)].map((_, c) => r * size + c));
  for (let c = 0; c < size; c++) lines.push([...Array(size)].map((_, r) => r * size + c));
  lines.push([...Array(size)].map((_, i) => i * size + i));
  lines.push([...Array(size)].map((_, i) => i * size + (size - 1 - i)));
  return lines;
}

export function findBingo(card) {
  const size = Math.round(Math.sqrt(card.length));
  for (const line of winningLines(size)) {
    if (line.every((i) => card[i]?.marked)) return line;
  }
  return null;
}
