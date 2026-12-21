import { describe, it, expect } from 'vitest';
import {
  createCard, spinCategory, categoryAnswer, markField, unmarkField, findBingo, winningLines,
  canMarkAny, BINGO_LEVELS, levelCategories,
} from '../src/lib/game/bingo.js';
import { makeRng } from '../src/lib/game/deck.js';

const count = (card) =>
  card.reduce((m, f) => ({ ...m, [f.cat]: (m[f.cat] || 0) + 1 }), {});

describe('Kategorien', () => {
  it('beide Seiten haben 5 Kategorien in den Farben grün, pink, gelb, lila, blau', () => {
    const a = levelCategories('leicht').map((c) => c.color);
    const b = levelCategories('schwer').map((c) => c.color);
    expect(a).toHaveLength(5);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(5);
  });

  it('Leicht und Schwer haben die richtigen Kategorien', () => {
    expect(levelCategories('leicht').map((c) => c.id)).toEqual(['act', 'before2000', 'year4', 'decade', 'year2']);
    expect(levelCategories('schwer').map((c) => c.id)).toEqual(['title', 'yearExact', 'artist', 'decade', 'year3']);
  });
});

describe('createCard', () => {
  for (const level of Object.keys(BINGO_LEVELS)) {
    it(`${level}: 25 Felder, jede Kategorie genau 5-mal`, () => {
      for (let seed = 1; seed <= 30; seed++) {
        const card = createCard(level, makeRng(seed));
        expect(card).toHaveLength(25);
        const c = count(card);
        expect(Object.keys(c).sort()).toEqual(levelCategories(level).map((x) => x.id).sort());
        expect(Object.values(c)).toEqual([5, 5, 5, 5, 5]);
        expect(card.every((f) => f.marked === false)).toBe(true);
      }
    });
  }

  it('Karten unterscheiden sich', () => {
    const a = createCard('leicht', makeRng(1)).map((f) => f.cat).join();
    const b = createCard('leicht', makeRng(2)).map((f) => f.cat).join();
    expect(a).not.toBe(b);
  });
});

describe('spinCategory', () => {
  it('liefert nur Kategorien der gewählten Seite, alle kommen vor', () => {
    const rng = makeRng(3);
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const r = spinCategory('schwer', rng);
      expect(levelCategories('schwer')[r.index]).toBe(r.category);
      seen.add(r.category.id);
    }
    expect(seen.size).toBe(5);
  });
});

describe('categoryAnswer', () => {
  const song = { title: 'Take On Me', artist: 'a-ha', year: 1985, act: 'band' };

  it('Band oder Solo', () => {
    expect(categoryAnswer('act', song)).toBe('Band');
    expect(categoryAnswer('act', { ...song, act: 'solo' })).toMatch(/Solo/);
  });

  it('Vor 2000?', () => {
    expect(categoryAnswer('before2000', song)).toBe('Ja (1985)');
    expect(categoryAnswer('before2000', { year: 2000 })).toBe('Nein (2000)');
    expect(categoryAnswer('before2000', { year: 1999 })).toBe('Ja (1999)');
  });

  it('Jahresbereiche und Jahrzehnt', () => {
    expect(categoryAnswer('year4', song)).toBe('1981 – 1989');
    expect(categoryAnswer('year3', song)).toBe('1982 – 1988');
    expect(categoryAnswer('year2', song)).toBe('1983 – 1987');
    expect(categoryAnswer('yearExact', song)).toBe('1985');
    expect(categoryAnswer('decade', song)).toBe('80er');
    expect(categoryAnswer('decade', { year: 2013 })).toBe('2010er');
  });

  it('Titel und Interpret', () => {
    expect(categoryAnswer('title', song)).toBe('Take On Me');
    expect(categoryAnswer('artist', song)).toBe('a-ha');
  });
});

describe('markField', () => {
  const card = createCard('leicht', makeRng(7));
  const idx = card.findIndex((f) => f.cat === 'act');

  it('markiert nur mit Guthaben der passenden Farbe', () => {
    expect(markField(card, idx, { decade: 1 }).ok).toBe(false);
    const r = markField(card, idx, { act: 1 });
    expect(r.ok).toBe(true);
    expect(r.card[idx].marked).toBe(true);
    expect(r.credits.act).toBe(0);
    expect(card[idx].marked).toBe(false); // Original unverändert
  });

  it('richtig = genau ein Kreuz', () => {
    const r1 = markField(card, idx, { act: 1 });
    const idx2 = card.findIndex((f, i) => f.cat === 'act' && i !== idx);
    expect(markField(r1.card, idx2, r1.credits).ok).toBe(false);
  });

  it('schon markiertes Feld geht nicht nochmal', () => {
    const r1 = markField(card, idx, { act: 2 });
    expect(markField(r1.card, idx, r1.credits).ok).toBe(false);
  });

  it('rückgängig gibt Guthaben zurück', () => {
    const r1 = markField(card, idx, { act: 1 });
    const r2 = unmarkField(r1.card, idx, r1.credits);
    expect(r2.card[idx].marked).toBe(false);
    expect(r2.credits.act).toBe(1);
  });

  it('canMarkAny erkennt, wenn alle Felder einer Farbe voll sind', () => {
    let c = card;
    let credits = { year2: 5 };
    card.forEach((f, i) => {
      if (f.cat === 'year2') ({ card: c, credits } = markField(c, i, credits));
    });
    expect(canMarkAny(c, { year2: 1 })).toBe(false);
    expect(canMarkAny(c, { act: 1 })).toBe(true);
  });
});

describe('findBingo (5×5)', () => {
  const empty = () => Array.from({ length: 25 }, () => ({ cat: 'act', marked: false }));
  const withMarks = (idxs) => empty().map((f, i) => ({ ...f, marked: idxs.includes(i) }));

  it('12 Gewinnlinien', () => {
    expect(winningLines()).toHaveLength(12);
  });

  it('erkennt Reihe, Spalte, beide Diagonalen', () => {
    expect(findBingo(withMarks([5, 6, 7, 8, 9]))).toEqual([5, 6, 7, 8, 9]);
    expect(findBingo(withMarks([2, 7, 12, 17, 22]))).toEqual([2, 7, 12, 17, 22]);
    expect(findBingo(withMarks([0, 6, 12, 18, 24]))).toEqual([0, 6, 12, 18, 24]);
    expect(findBingo(withMarks([4, 8, 12, 16, 20]))).toEqual([4, 8, 12, 16, 20]);
  });

  it('kein Bingo bei 4 von 5 oder verstreuten Feldern', () => {
    expect(findBingo(withMarks([5, 6, 7, 8]))).toBeNull();
    expect(findBingo(withMarks([0, 1, 2, 3, 5, 10, 15, 21, 23]))).toBeNull();
    expect(findBingo(empty())).toBeNull();
  });
});
