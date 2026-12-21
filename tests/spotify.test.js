import { describe, it, expect } from 'vitest';
import { normalize, scoreCandidate } from '../src/lib/spotify/resolve.js';
import { pickDevice } from '../src/lib/spotify/player.js';
import { parseTrackId, parsePlaylistId } from '../src/lib/spotify/api.js';

const t = (name, artist, album = 'Album', date = '1975-10-31') => ({
  name, artists: [{ name: artist }], album: { name: album, release_date: date },
});

describe('Treffer-Auswahl', () => {
  const song = { title: 'Bohemian Rhapsody', artist: 'Queen', year: 1975 };

  it('normalize entfernt Zusätze', () => {
    expect(normalize('Bohemian Rhapsody - Remastered 2011')).toBe('bohemian rhapsody');
    expect(normalize('Über den Wolken')).toBe('uber den wolken');
    expect(normalize('Ein bißchen Frieden')).toBe('ein bisschen frieden');
  });

  it('Original schlägt Live, Karaoke und Remaster-Compilation', () => {
    const orig = scoreCandidate(song, t('Bohemian Rhapsody - Remastered 2011', 'Queen', 'A Night At The Opera', '1975-11-21'));
    const live = scoreCandidate(song, t('Bohemian Rhapsody - Live Aid', 'Queen', 'Live Aid', '1985'));
    const kara = scoreCandidate(song, t('Bohemian Rhapsody (Karaoke Version)', 'Karaoke Hits'));
    const comp = scoreCandidate(song, t('Bohemian Rhapsody', 'Queen', 'Greatest Hits', '2011'));
    expect(orig).toBeGreaterThan(live);
    expect(orig).toBeGreaterThan(kara);
    expect(orig).toBeGreaterThan(comp);
    expect(kara).toBeLessThan(40);
  });
});

describe('Geräteauswahl', () => {
  const ipad = { id: 'ipad', name: 'iPad', type: 'Tablet', is_active: false };
  const phone = { id: 'phone', name: 'Handy', type: 'Smartphone', is_active: true };

  const echo = { id: 'echo', name: 'Echo Dot', type: 'Speaker', is_active: true };
  it('keine Geräte', () => expect(pickDevice([], null).error).toBe('none'));
  it('einziges iPad', () => expect(pickDevice([ipad], null).device.id).toBe('ipad'));
  it('gespeichertes Gerät hat Vorrang', () => expect(pickDevice([ipad, phone], 'ipad').device.id).toBe('ipad'));
  it('iPad eingeschlafen → NICHT auf Alexa ausweichen', () => {
    expect(pickDevice([echo], 'ipad').error).toBe('asleep');
    expect(pickDevice([], 'ipad').error).toBe('asleep');
  });
  it('ohne Speicherung: genau ein iPad/Handy wird genommen, auch wenn Alexa aktiv ist', () =>
    expect(pickDevice([echo, ipad], null).device.id).toBe('ipad'));
  it('nur Lautsprecher/PC → auswählen lassen', () =>
    expect(pickDevice([echo, { id: 'pc', type: 'Computer' }], null).error).toBe('choose'));
  it('iPad und Handy → auswählen', () => expect(pickDevice([ipad, phone], null).error).toBe('choose'));
  it('nur gesperrte Geräte', () =>
    expect(pickDevice([{ ...ipad, is_restricted: true }], null).error).toBe('restricted'));
});

describe('Links erkennen', () => {
  it('Track', () => {
    expect(parseTrackId('https://open.spotify.com/intl-de/track/4u7EnebtmKWzUH433cf5Qv?si=abc')).toBe('4u7EnebtmKWzUH433cf5Qv');
    expect(parseTrackId('spotify:track:4u7EnebtmKWzUH433cf5Qv')).toBe('4u7EnebtmKWzUH433cf5Qv');
    expect(parseTrackId('quatsch')).toBeNull();
  });
  it('Playlist', () => {
    expect(parsePlaylistId('https://open.spotify.com/playlist/37i9dQZF1DXbTxeAdrVG2l?si=x')).toBe('37i9dQZF1DXbTxeAdrVG2l');
  });
});

import { isSilenceCandidate } from '../src/lib/spotify/keepalive.js';

describe('Stille-Track zum Wachhalten', () => {
  const tr = (name, min = 10, artist = 'Some Artist', album = 'Album') => ({
    id: 'x', name, duration_ms: min * 60000, artists: [{ name: artist }], album: { name: album },
  });
  it('erkennt Stille-Titel, auch mit Klammern und Zusätzen', () => {
    for (const n of ['10 Minutes of Silence', 'Silent Track', '30 Minuten Stille', 'Silence (10 Minutes)', 'Silence - 1 Hour', 'Pure Silence 5 min'])
      expect(isSilenceCandidate(tr(n)), n).toBe(true);
  });
  it('„Silence“ allein nur, wenn der Interpret auch nach Stille klingt', () => {
    expect(isSilenceCandidate(tr('Silence', 10, 'Silence Recordings'))).toBe(true);
    expect(isSilenceCandidate(tr('Silence', 10, 'Delerium', 'Karma'))).toBe(false);
    expect(isSilenceCandidate(tr('Silence', 3, 'Marshmello', 'Silence'))).toBe(false);
    expect(isSilenceCandidate(tr('Silence', 7, 'Delerium', 'Silence'))).toBe(false);
  });
  it('lehnt echte Songs ab', () => {
    for (const [n, a] of [['Enjoy the Silence', 'Depeche Mode'], ['Silent Night', 'Bing Crosby'], ['The Sound of Silence', 'Simon & Garfunkel'], ['Silent Lucidity', 'Queensrÿche'], ['Stille Nacht', 'Heintje'], ['Silence', 'Delerium']])
      expect(isSilenceCandidate(tr(n, 6, a, 'Greatest Hits')), n).toBe(false);
  });
  it('zu kurze Tracks zählen nicht', () => expect(isSilenceCandidate(tr('10 Minutes of Silence', 1))).toBe(false));
});
