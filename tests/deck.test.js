import { describe, it, expect } from 'vitest';
import { filterSongs, createDeck, drawNext, makeRng, decadeOf, decadeLabel } from '../src/lib/game/deck.js';
import { isCorrectSlot, insertCard } from '../src/lib/game/timeline.js';
import songs from '../src/data/songs.json';

const sample = [
  { id: 'a', year: 1965, genre: 'Rock', language: 'en' },
  { id: 'b', year: 1984, genre: 'Pop', language: 'de' },
  { id: 'c', year: 1989, genre: 'Pop', language: 'en' },
  { id: 'd', year: 2012, genre: 'Hip-Hop', language: 'fr' },
];

describe('filterSongs', () => {
  it('ohne Filter alles', () => {
    expect(filterSongs(sample)).toHaveLength(4);
    expect(filterSongs(sample, { decades: [], genres: [], languages: [] })).toHaveLength(4);
  });
  it('Jahrzehnt, Genre, Sprache kombiniert', () => {
    expect(filterSongs(sample, { decades: [1980] }).map((s) => s.id)).toEqual(['b', 'c']);
    expect(filterSongs(sample, { decades: [1980], languages: ['de'] }).map((s) => s.id)).toEqual(['b']);
    expect(filterSongs(sample, { genres: ['Pop', 'Rock'] }).map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(filterSongs(sample, { languages: ['other'] }).map((s) => s.id)).toEqual(['d']);
  });
});

describe('Stapel', () => {
  it('keine Wiederholung, alle Songs kommen dran', () => {
    let deck = createDeck(sample, makeRng(3));
    const played = [];
    for (;;) {
      const r = drawNext(deck, played);
      if (!r.id) break;
      played.push(r.id);
      deck = r.deck;
    }
    expect(played.sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('überspringt bereits gespielte', () => {
    expect(drawNext(['a', 'b', 'c'], ['a', 'b']).id).toBe('c');
    expect(drawNext(['a'], ['a']).id).toBeNull();
  });
  it('doppelte IDs kommen nur einmal in den Stapel', () => {
    expect(createDeck([...sample, sample[0]])).toHaveLength(4);
  });
});

describe('Jahrzehnte', () => {
  it('rechnet und beschriftet', () => {
    expect(decadeOf(1989)).toBe(1980);
    expect(decadeOf(2000)).toBe(2000);
    expect(decadeLabel(1960)).toBe('60er');
    expect(decadeLabel(2010)).toBe('2010er');
  });
});

describe('Zeitleiste', () => {
  const tl = [{ year: 1970 }, { year: 1990 }, { year: 2005 }];
  it('prüft Lücken', () => {
    expect(isCorrectSlot(tl, 0, 1965)).toBe(true);
    expect(isCorrectSlot(tl, 0, 1975)).toBe(false);
    expect(isCorrectSlot(tl, 1, 1980)).toBe(true);
    expect(isCorrectSlot(tl, 1, 1990)).toBe(true);
    expect(isCorrectSlot(tl, 2, 1990)).toBe(true);
    expect(isCorrectSlot(tl, 3, 2020)).toBe(true);
    expect(isCorrectSlot(tl, 3, 2000)).toBe(false);
  });
  it('fügt sortiert ein', () => {
    expect(insertCard(tl, { year: 1980 }).map((c) => c.year)).toEqual([1970, 1980, 1990, 2005]);
  });
});

describe('songs.json', () => {
  it('Pflichtfelder und eindeutige IDs', () => {
    const ids = new Set();
    for (const s of songs) {
      expect(s.id).toBeTruthy();
      expect(ids.has(s.id)).toBe(false);
      ids.add(s.id);
      expect(typeof s.title).toBe('string');
      expect(typeof s.artist).toBe('string');
      expect(Number.isInteger(s.year)).toBe(true);
      expect(s.year).toBeGreaterThanOrEqual(1955);
      expect(s.year).toBeLessThanOrEqual(2026);
      expect(['de', 'en', 'other']).toContain(s.language);
      expect(typeof s.yearUncertain).toBe('boolean');
    }
  });
  it('erste Wörter haben höchstens 5 Wörter', () => {
    for (const s of songs) {
      if (s.firstWords) expect(s.firstWords.trim().split(/\s+/).length).toBeLessThanOrEqual(5);
    }
  });
  it('jeder Song ist als Band, Solo oder Duett markiert (Bingo „Band oder Solo“)', () => {
    for (const s of songs) expect(['band', 'solo', 'duett'], `${s.id} act`).toContain(s.act);
  });
  it('keine doppelten Songs', () => {
    const keys = songs.map((s) => `${s.title}|${s.artist}`.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
});
