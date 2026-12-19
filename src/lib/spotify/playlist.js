// Import einer eigenen Spotify-Playlist.
// Seit Februar 2026 liefert Spotify im Development Mode Playlist-Inhalte nur
// für Playlists, die man selbst besitzt oder bei denen man mitarbeitet.
import { spotify, SpotifyError } from './api.js';

export async function fetchPlaylist(playlistId) {
  let meta = null;
  try {
    meta = await spotify(`/playlists/${playlistId}`, { query: { fields: 'name,owner(display_name,id)' } });
  } catch (e) {
    if (e instanceof SpotifyError && e.status === 404) throw new Error('Playlist nicht gefunden.');
    throw e;
  }

  const tracks = [];
  let offset = 0;
  for (let page = 0; page < 40; page++) {
    let data;
    try {
      data = await spotify(`/playlists/${playlistId}/items`, { query: { limit: 50, offset } });
    } catch (e) {
      // Ältere Endpunkt-Variante als Rückfall
      if (e instanceof SpotifyError && e.status === 404 && page === 0) {
        data = await spotify(`/playlists/${playlistId}/tracks`, { query: { limit: 50, offset } });
      } else if (e instanceof SpotifyError && e.status === 403) {
        throw new Error(
          'Spotify gibt den Inhalt dieser Playlist nicht heraus. Das klappt nur bei Playlists, die dir gehören.',
        );
      } else throw e;
    }
    const items = data?.items ?? [];
    for (const it of items) {
      const t = it.item ?? it.track;
      if (!t || t.type !== 'track' || t.is_local || !t.id) continue;
      const date = t.album?.release_date || '';
      tracks.push({
        spotifyId: t.id,
        title: t.name,
        artist: (t.artists || []).map((a) => a.name).join(', '),
        spotifyYear: Number(date.slice(0, 4)) || null,
        album: t.album?.name || '',
      });
    }
    if (!data?.next || items.length === 0) break;
    offset += items.length;
  }

  if (!tracks.length) {
    throw new Error(
      'Keine Songs erhalten. Spotify gibt im Entwicklermodus nur Songs aus eigenen Playlists heraus. Kopiere die Songs zuerst in eine eigene Playlist (siehe Anleitung).',
    );
  }
  return { name: meta?.name || 'Playlist', owner: meta?.owner?.display_name, tracks };
}
