// Songbibliothek: kuratierte Liste + eigene Korrekturen + importierte Playlists.
import builtin from '../data/songs.json';

const K_OVERRIDES = 'mq.songOverrides'; // { songId: { year?, spotifyId?, firstWords?, … } }
const K_CUSTOM = 'mq.customSongs'; // [{ id:'c…', …, playlist }]

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function getOverrides() {
  return read(K_OVERRIDES, {});
}

export function setOverride(songId, patch) {
  const all = getOverrides();
  const next = { ...(all[songId] || {}), ...patch };
  for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
  if (Object.keys(next).length) all[songId] = next;
  else delete all[songId];
  localStorage.setItem(K_OVERRIDES, JSON.stringify(all));
}

export function getCustomSongs() {
  return read(K_CUSTOM, []);
}

export function saveCustomSongs(list) {
  localStorage.setItem(K_CUSTOM, JSON.stringify(list));
}

export function addCustomSongs(songs) {
  const existing = getCustomSongs();
  const known = new Set(existing.map((s) => s.spotifyId));
  const fresh = songs.filter((s) => !known.has(s.spotifyId));
  saveCustomSongs([...existing, ...fresh]);
  return fresh.length;
}

export function removeCustomPlaylist(playlistName) {
  saveCustomSongs(getCustomSongs().filter((s) => s.playlist !== playlistName));
}

export function builtinSongs() {
  const o = getOverrides();
  return builtin.map((s) => ({ ...s, ...(o[s.id] || {}), source: 'builtin' }));
}

/** Alle Songs je nach Quelle. */
export function allSongs({ builtin: useBuiltin = true, custom = true } = {}) {
  const list = [];
  if (useBuiltin) list.push(...builtinSongs());
  if (custom) list.push(...getCustomSongs().map((s) => ({ ...s, source: 'custom' })));
  return list;
}

export function songById(id) {
  return allSongs().find((s) => s.id === id) || null;
}

export function customPlaylists() {
  const m = new Map();
  for (const s of getCustomSongs()) m.set(s.playlist, (m.get(s.playlist) || 0) + 1);
  return [...m.entries()].map(([name, count]) => ({ name, count }));
}
