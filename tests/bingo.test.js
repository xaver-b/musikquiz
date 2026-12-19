import { describe, it, expect } from 'vitest';
import {
  createCard, correctCategories, markField, unmarkField, findBingo, winningLines,
  canMarkAny, BINGO_CATEGORIES,
} from '../src/lib/game/bingo.js';
import { makeRng } from '../src/lib/game/deck.js';

const count = (card) =>
  card.reduce((m, f) => ({ ...m, [f.cat]: (m[f.cat] || 0) + 1 }), {});

describe('createCard', () => {
  it('16 Felder, alle Kategorien, Verteilung 3-3-3-3-2-2', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const card = createCard(makeRng(seed));
      expect(card).toHaveLength(16);
      const c = count(card);
      expect(Object.keys(c).sort()).toEqual(BINGO_CATEGORIES.map((x) => x.id).sort());
      expect(Object.values(c).sort()).toEqual([2, 2, 3, 3, 3, 3]);
      expect(card.every((f) => f.marked === false)).toBe(true);
    }
  });

  it('Karten unterscheiden sich', () => {
    const a = createCard(makeRng(1)).map((f) => f.cat).join();
    const b = createCard(makeRng(2)).map((f) => f.cat).join();
    expect(a).not.toBe(b);
  });
});

describe('correctCategories', () => {
  const song = { year: 1984, firstWords: 'Some words here and there' };

  it('Jahr ±2 und Jahrzehnt aus der Jahresschätzung', () => {
    expect(correctCategories({ yearGuess: 1986 }, song)).toEqual(['year', 'decade']);
    expect(correctCategories({ yearGuess: 1987 }, song)).toEqual(['decade']);
    expect(correctCategories({ yearGuess: 1982 }, song)).toEqual(['year', 'decade']);
    expect(correctCategories({ yearGuess: 1979 }, song)).toEqual([]);
  });

  it('±2 über die Jahrzehntgrenze zählt nur fürs Jahr', () => {
    expect(correctCategories({ yearGuess: 1979 }, { year: 1981 })).toEqual(['year']);
  });

  it('alle Kategorien', () => {
    expect(
      correctCategories({ title: true, artist: true, words: true, genre: true, yearGuess: 1984 }, song),
    ).toEqual(['title', 'artist', 'year', 'decade', 'words', 'genre']);
  });

  it('keine Wörter bei Songs ohne Text', () => {
    expect(correctCategories({ words: true }, { year: 1984, firstWords: '' })).toEqual([]);
  });
});

describe('markField', () => {
  const card = createCard(makeRng(7));
  const idx = card.findIndex((f) => f.cat === 'title');

  it('markiert nur mit Guthaben der passenden Farbe', () => {
    expect(markField(card, idx, { artist: 1 }).ok).toBe(false);
    const r = markField(card, idx, { title: 1 });
    expect(r.ok).toBe(true);
    expect(r.card[idx].marked).toBe(true);
    expect(r.credits.title).toBe(0);
    expect(card[idx].marked).toBe(false); // Original unverändert
  });

  it('ein richtiges Ergebnis = genau ein Kreuz', () => {
    const r1 = markField(card, idx, { title: 1 });
    const idx2 = card.findIndex((f, i) => f.cat === 'title' && i !== idx);
    const r2 = markField(r1.card, idx2, r1.credits);
    expect(r2.ok).toBe(false);
  });

  it('schon markiertes Feld geht nicht nochmal', () => {
    const r1 = markField(card, idx, { title: 2 });
    expect(markField(r1.card, idx, r1.credits).ok).toBe(false);
  });

  it('rückgängig gibt Guthaben zurück', () => {
    const r1 = markField(card, idx, { title: 1 });
    const r2 = unmarkField(r1.card, idx, r1.credits);
    expect(r2.card[idx].marked).toBe(false);
    expect(r2.credits.title).toBe(1);
  });

  it('canMarkAny erkennt, wenn alle Felder einer Farbe voll sind', () => {
    let c = card;
    let credits = { genre: 5 };
    card.forEach((f, i) => {
      if (f.cat === 'genre') ({ card: c, credits } = markField(c, i, credits));
    });
    expect(canMarkAny(c, credits)).toBe(false);
    expect(canMarkAny(c, { title: 1 })).toBe(true);
  });
});

describe('findBingo', () => {
  const empty = () => Array.from({ length: 16 }, () => ({ cat: 'title', marked: false }));
  const withMarks = (idxs) => empty().map((f, i) => ({ ...f, marked: idxs.includes(i) }));

  it('10 Gewinnlinien', () => {
    expect(winningLines()).toHaveLength(10);
  });

  it('erkennt Reihe, Spalte, beide Diagonalen', () => {
    expect(findBingo(withMarks([4, 5, 6, 7]))).toEqual([4, 5, 6, 7]);
    expect(findBingo(withMarks([2, 6, 10, 14]))).toEqual([2, 6, 10, 14]);
    expect(findBingo(withMarks([0, 5, 10, 15]))).toEqual([0, 5, 10, 15]);
    expect(findBingo(withMarks([3, 6, 9, 12]))).toEqual([3, 6, 9, 12]);
  });

  it('kein Bingo bei 3 von 4 oder verstreuten Feldern', () => {
    expect(findBingo(withMarks([4, 5, 6]))).toBeNull();
    expect(findBingo(withMarks([0, 1, 2, 4, 8, 13, 15]))).toBeNull();
    expect(findBingo(empty())).toBeNull();
  });
});
