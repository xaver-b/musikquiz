import { describe, it, expect } from 'vitest';
import { drawRandom, decadeOf, decadeLabel } from '../src/lib/deck.js';
import songs from '../src/data/songs.json';

const GENRES = ['Pop', 'Rock', 'Schlager', 'Deutschpop', 'Hip-Hop', 'Dance & Elektro', 'Soul, R&B & Disco'];

describe('Ziehen ohne Wiederholung', () => {
  const ids = ['a', 'b', 'c', 'd'];
  it('kein Song doppelt, bis alle durch sind', () => {
    let played = [];
    const seen = [];
    for (let i = 0; i < ids.length; i++) {
      const r = drawRandom(ids, played);
      expect(r.reshuffled).toBe(false);
      seen.push(r.id);
      played = r.played;
    }
    expect([...seen].sort()).toEqual(ids);
  });
  it('danach wird neu gemischt', () => {
    const r = drawRandom(ids, ['a', 'b', 'c', 'd']);
    expect(r.reshuffled).toBe(true);
    expect(ids).toContain(r.id);
    expect(r.played).toEqual([r.id]);
  });
  it('ignoriert unbekannte IDs in der Gespielt-Liste', () => {
    const r = drawRandom(ids, ['x', 'a', 'b', 'c']);
    expect(r.id).toBe('d');
    expect(r.reshuffled).toBe(false);
  });
  it('leere Liste liefert null', () => {
    expect(drawRandom([], []).id).toBeNull();
  });
  it('verändert die Eingabe nicht', () => {
    const played = ['a'];
    drawRandom(ids, played);
    expect(played).toEqual(['a']);
  });
});

describe('Jahrzehnte', () => {
  it('rechnet und beschriftet', () => {
    expect(decadeOf(1989)).toBe(1980);
    expect(decadeLabel(1960)).toBe('60er');
    expect(decadeLabel(2010)).toBe('2010er');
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
      expect(GENRES, `${s.id} genre`).toContain(s.genre);
      expect(['de', 'en', 'other']).toContain(s.language);
      expect(typeof s.yearUncertain).toBe('boolean');
    }
  });
  it('jeder Song ist als Band, Solo oder Duett markiert', () => {
    for (const s of songs) expect(['band', 'solo', 'duett'], `${s.id} act`).toContain(s.act);
  });
  it('keine doppelten Songs', () => {
    const keys = songs.map((s) => `${s.title}|${s.artist}`.toLowerCase());
    expect(new Set(keys).size).toBe(keys.length);
  });
});
