// Findet zur kuratierten Songliste die passende Spotify-Track-ID (über die Suche).
import { spotify } from './api.js';

const K_CACHE = 'mq.trackCache';

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(K_CACHE)) || {};
  } catch {
    return {};
  }
}

export function getCached(songId) {
  return readCache()[songId] || null;
}

export function setCached(songId, info) {
  const c = readCache();
  if (info) c[songId] = info;
  else delete c[songId];
  localStorage.setItem(K_CACHE, JSON.stringify(c));
}

export function clearCache() {
  localStorage.removeItem(K_CACHE);
}

export function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\s+-\s+.*$/, ' ') // "Titel - Remastered 2011"
    .replace(/feat\..*$/, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const BAD = /\b(live|karaoke|instrumental|cover|tribute|acoustic|demo|sped up|slowed|remix|re-?recorded|8-bit|lullaby)\b/i;

export function trackInfo(t) {
  return {
    id: t.id,
    name: t.name,
    artists: (t.artists || []).map((a) => a.name).join(', '),
    album: t.album?.name,
    releaseDate: t.album?.release_date,
    durationMs: t.duration_ms,
  };
}

/** Bewertet einen Suchtreffer: je höher, desto besser. */
export function scoreCandidate(song, t) {
  const wantTitle = normalize(song.title);
  const gotTitle = normalize(t.name);
  const wantArtist = normalize(song.artist.split(/,| feat\.| & | und /i)[0]);
  const gotArtists = (t.artists || []).map((a) => normalize(a.name));
  let score = 0;
  if (gotTitle === wantTitle) score += 50;
  else if (gotTitle.startsWith(wantTitle) || wantTitle.startsWith(gotTitle)) score += 30;
  else if (gotTitle.includes(wantTitle) || wantTitle.includes(gotTitle)) score += 15;
  if (gotArtists.some((a) => a === wantArtist)) score += 40;
  else if (gotArtists.some((a) => a.includes(wantArtist) || wantArtist.includes(a))) score += 25;
  const songWantsVariant = BAD.test(song.title);
  const full = `${t.name} ${t.album?.name || ''}`;
  if (!songWantsVariant && BAD.test(full)) score -= 35;
  if (/karaoke|tribute|made famous|originally performed/i.test(full + (t.artists || []).map((a) => a.name).join(' ')))
    score -= 60;
  // Frühere Album-Veröffentlichung = eher Original (Remaster-Alben sind später)
  const y = Number(String(t.album?.release_date || '').slice(0, 4));
  if (y && song.year) score -= Math.min(Math.abs(y - song.year), 20) * 0.3;
  return score;
}

async function search(q) {
  const data = await spotify('/search', {
    query: { q, type: 'track', limit: 10, market: 'from_token' },
  });
  return data?.tracks?.items ?? [];
}

/**
 * Liefert { id, name, artists, … } oder null.
 * Reihenfolge: feste ID in der Songliste → Cache → Spotify-Suche.
 */
export async function resolveSong(song, { force = false } = {}) {
  if (song.spotifyId && !force) return { id: song.spotifyId, fixed: true };
  if (!force) {
    const c = getCached(song.id);
    if (c) return c;
  }
  const artist = song.artist.split(/,| feat\. | & /i)[0].trim();
  const title = song.title.replace(/\(.*?\)/g, '').trim() || song.title;
  let items = await search(`track:${title} artist:${artist}`);
  if (!items.length) items = await search(`${title} ${artist}`);
  if (!items.length) return null;
  const best = items
    .map((t) => ({ t, s: scoreCandidate(song, t) }))
    .sort((a, b) => b.s - a.s)[0];
  if (best.s < 40) return null;
  const info = { ...trackInfo(best.t), auto: true };
  setCached(song.id, info);
  return info;
}
