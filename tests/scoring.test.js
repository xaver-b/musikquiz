import { describe, it, expect } from 'vitest';
import { yearPoints, scoreAnswer, parseYear, maxPoints, ranking } from '../src/lib/game/scoring.js';

describe('yearPoints', () => {
  const cases = [
    [1975, 6],
    [1974, 5], [1976, 5],
    [1973, 4], [1972, 4], [1978, 4],
    [1971, 3], [1970, 3], [1980, 3],
    [1969, 2], [1965, 2], [1985, 2],
    [1964, 1], [1960, 1], [1990, 1],
    [1959, 0], [1991, 0], [2020, 0],
  ];
  for (const [guess, pts] of cases) {
    it(`Schätzung ${guess} bei 1975 → ${pts} Punkte`, () => {
      expect(yearPoints(guess, 1975)).toBe(pts);
    });
  }

  it('keine oder ungültige Eingabe gibt 0', () => {
    expect(yearPoints(null, 1975)).toBe(0);
    expect(yearPoints('', 1975)).toBe(0);
    expect(yearPoints('abc', 1975)).toBe(0);
    expect(yearPoints(1975.5, 1975)).toBe(0);
  });

  it('nimmt Text-Eingaben an', () => {
    expect(yearPoints('1975', 1975)).toBe(6);
    expect(yearPoints(' 1977 ', 1975)).toBe(4);
  });
});

describe('parseYear', () => {
  it('ergänzt zweistellige Jahre', () => {
    expect(parseYear('85')).toBe(1985);
    expect(parseYear('05')).toBe(2005);
    expect(parseYear('30')).toBe(2030);
    expect(parseYear('31')).toBe(1931);
  });
  it('lehnt Unsinn ab', () => {
    expect(parseYear('1234')).toBeNull();
    expect(parseYear('3000')).toBeNull();
  });
});

describe('scoreAnswer', () => {
  const song = { year: 1975, firstWords: 'Is this the real life' };

  it('alles richtig', () => {
    const r = scoreAnswer({ title: true, artist: true, words: true, yearGuess: 1975 }, song);
    expect(r).toEqual({ title: 3, artist: 3, words: 3, year: 6, total: 15 });
    expect(r.total).toBe(maxPoints(song));
  });

  it('nichts richtig', () => {
    const r = scoreAnswer({ title: false, artist: false, words: false, yearGuess: 1940 }, song);
    expect(r.total).toBe(0);
  });

  it('eigene Punktwerte', () => {
    const r = scoreAnswer({ title: true, artist: false, words: true, yearGuess: 1977 }, song, {
      title: 2, artist: 2, words: 5,
    });
    expect(r).toEqual({ title: 2, artist: 0, words: 5, year: 4, total: 11 });
  });

  it('keine Wörter-Punkte bei Songs ohne Text', () => {
    const instrumental = { year: 1975, firstWords: '' };
    const r = scoreAnswer({ title: true, artist: true, words: true, yearGuess: 1975 }, instrumental);
    expect(r.words).toBe(0);
    expect(maxPoints(instrumental)).toBe(12);
  });
});

describe('ranking', () => {
  it('gleiche Plätze bei Gleichstand', () => {
    const r = ranking([
      { id: 'a', score: 10 }, { id: 'b', score: 20 }, { id: 'c', score: 10 }, { id: 'd', score: 5 },
    ]);
    expect(r.map((p) => [p.id, p.place])).toEqual([['b', 1], ['a', 2], ['c', 2], ['d', 4]]);
  });
});
