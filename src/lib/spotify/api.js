// Dünne Hülle um die Spotify Web API: Token, Wiederholung bei 401/429, Fehlertexte.
import { getAccessToken, missingScopes } from './auth.js';

const BASE = 'https://api.spotify.com/v1';

export class SpotifyError extends Error {
  constructor(status, message, reason) {
    super(message);
    this.status = status;
    this.reason = reason;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function spotify(path, { method = 'GET', query, body, retry = 2 } = {}) {
  let token = await getAccessToken();
  if (!token) throw new SpotifyError(401, 'Nicht bei Spotify angemeldet.');

  const url = new URL(BASE + path);
  if (query) for (const [k, v] of Object.entries(query)) if (v != null) url.searchParams.set(k, v);

  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 401 && attempt < retry) {
      token = await getAccessToken({ forceRefresh: true });
      continue;
    }
    if (res.status === 429 && attempt < retry) {
      const wait = Number(res.headers.get('Retry-After') || 1);
      await sleep(Math.min(wait, 10) * 1000);
      continue;
    }
    if (res.status === 204 || res.status === 202) return null;

    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = null;
    }
    if (!res.ok) {
      const msg = data?.error?.message || `Spotify-Fehler ${res.status}`;
      if (res.status === 403 && /insufficient client scope/i.test(msg)) {
        const missing = missingScopes();
        throw new SpotifyError(
          403,
          missing.length
            ? 'Spotify hat der App eine Berechtigung nicht erteilt („Insufficient client scope“). Bitte in den Einstellungen auf „Neu anmelden“ tippen.'
            : `Spotify lehnt diesen Aufruf ab (${method} ${path}, „Insufficient client scope“). Neu anmelden hilft hier nicht – bitte diese Meldung als Screenshot schicken.`,
          'SCOPE',
        );
      }
      throw new SpotifyError(res.status, msg, data?.error?.reason);
    }
    return data;
  }
}

/** Track-ID aus Link, URI oder reiner ID. */
export function parseTrackId(input) {
  const s = (input || '').trim();
  const m = s.match(/track[/:]([A-Za-z0-9]{22})/) || s.match(/^([A-Za-z0-9]{22})$/);
  return m ? m[1] : null;
}

/** Playlist-ID aus Link, URI oder reiner ID. */
export function parsePlaylistId(input) {
  const s = (input || '').trim();
  const m = s.match(/playlist[/:]([A-Za-z0-9]{22})/) || s.match(/^([A-Za-z0-9]{22})$/);
  return m ? m[1] : null;
}
