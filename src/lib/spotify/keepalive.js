// iOS legt die Spotify-App schlafen, wenn sie länger pausiert im Hintergrund liegt –
// dann verschwindet das iPad aus der Geräteliste. Gegenmittel: In Pausen läuft auf dem
// iPad ein „Stille“-Track in Dauerschleife. Man hört nichts, aber Spotify bleibt wach.
import { spotify, parseTrackId } from './api.js';
import { normalize } from './resolve.js';

const K_ON = 'mq.keepAwake';
const K_ID = 'mq.silenceId';
const K_OWN = 'mq.silenceOwn';

export function keepAwakeEnabled() {
  return localStorage.getItem(K_ON) !== 'off';
}
export function setKeepAwake(on) {
  localStorage.setItem(K_ON, on ? 'on' : 'off');
}

/** Eigener Stille-Track (Link) – hat Vorrang vor der automatischen Suche. */
export function getOwnSilence() {
  return localStorage.getItem(K_OWN) || '';
}
export function setOwnSilence(link) {
  const id = parseTrackId(link || '');
  if (id) localStorage.setItem(K_OWN, id);
  else localStorage.removeItem(K_OWN);
  return id;
}

// Nur Titel, die eindeutig nach Stille klingen – NICHT „Enjoy the Silence“, „Silent Night“ usw.
const MIN = '(min|mins|minute|minutes|minuten)';
const SILENT_NAME = [
  // „10 Minutes of Silence“, „30 Minuten Stille“, „Silence (10 min)“ – die Dauer muss im Titel stehen
  new RegExp(`^\\d+\\s*${MIN}\\s*(of\\s*)?(pure\\s*|absolute\\s*|total\\s*)?(silence|stille)$`),
  new RegExp(`^(pure\\s*|absolute\\s*)?(silence|stille)\\s*\\d+\\s*${MIN}$`),
  /\bminutes? of (pure |absolute |total )?silence\b/,
  /^silent track( \d+)?$/,
];

export function isSilenceCandidate(track) {
  if (!track?.id || !track.name) return false;
  if ((track.duration_ms || 0) < 120000) return false;
  const n = normalize(track.name);
  return SILENT_NAME.some((r) => r.test(n));
}

export async function findSilenceTrack() {
  const own = localStorage.getItem(K_OWN);
  if (own) return own;
  const cached = localStorage.getItem(K_ID);
  if (cached) return cached;
  for (const q of ['minutes of silence', 'silent track', 'silence 10 minutes']) {
    try {
      const data = await spotify('/search', { query: { q, type: 'track', limit: 10, market: 'DE' } });
      const items = (data?.tracks?.items || []).filter(isSilenceCandidate);
      // Längere Tracks bevorzugen (weniger Wiederholungen)
      items.sort((a, b) => b.duration_ms - a.duration_ms);
      if (items[0]) {
        localStorage.setItem(K_ID, items[0].id);
        return items[0].id;
      }
    } catch {
      /* nächste Suche probieren */
    }
  }
  return null;
}

export function forgetSilenceTrack() {
  localStorage.removeItem(K_ID);
}
