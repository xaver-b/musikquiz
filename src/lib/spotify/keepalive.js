// iOS legt die Spotify-App schlafen, wenn sie länger pausiert im Hintergrund liegt –
// dann verschwindet das iPad aus der Geräteliste. Gegenmittel: In Pausen läuft auf dem
// iPad ein „Stille“-Track in Dauerschleife. Man hört nichts, aber Spotify bleibt wach.
import { spotify, parseTrackId } from './api.js';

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

// Eigene, schonende Normalisierung (Klammern bleiben erhalten: „Silence (10 Minutes)“)
const clean = (t) =>
  (t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const SILENT_WORD = /\b(silence|silent|stille|leise)\b/;
// Echte Songs, die nur so heißen, ausschließen
const SONG_WORDS = /\b(enjoy|night|nacht|sound|lucidity|breaking|deafening|golden|of the lambs|my|your|in the|is|keep|lyrics|remix|feat|mix)\b/;

/**
 * Ist das ein Stille-Track? Streng, damit nie ein echter Song läuft:
 * - Titel enthält „silence/silent/stille“, aber keine typischen Songwörter
 * - UND (Titel nennt eine Dauer wie „10 minutes“ ODER „silent track“
 *        ODER der Interpret heißt selbst nach Stille und der Track ist ≥ 5 Minuten)
 * - mindestens 2 Minuten lang
 */
export function isSilenceCandidate(track) {
  if (!track?.id || !track.name) return false;
  if ((track.duration_ms || 0) < 120000) return false;
  const name = clean(track.name);
  if (!SILENT_WORD.test(name) || SONG_WORDS.test(name)) return false;
  const hasDuration = /\b\d+\s*(min|mins|minute|minutes|minuten|hour|hours|stunde|stunden|h)\b/.test(name);
  if (hasDuration || /\bsilent track\b/.test(name)) return true;
  // Nur „Silence“: der INTERPRET muss auch nach Stille klingen und der Track lang sein
  // (nicht Marshmello/Delerium usw., deren Single/Album ebenfalls „Silence“ heißt)
  const artist = clean((track.artists || []).map((a) => a.name).join(' '));
  return SILENT_WORD.test(artist) && track.duration_ms >= 300000;
}

const QUERIES = ['10 minutes of silence', 'silent track', 'silence 10 minutes', 'stille 10 minuten', 'pure silence', 'silence'];

/** Sucht einen Stille-Track. Gibt { id, name } oder null zurück. */
export async function findSilenceTrack() {
  const own = localStorage.getItem(K_OWN);
  if (own) return own;
  const cached = localStorage.getItem(K_ID);
  if (cached) return cached;
  for (const q of QUERIES) {
    try {
      const data = await spotify('/search', { query: { q, type: 'track', limit: 10, market: 'DE' } });
      const items = (data?.tracks?.items || []).filter(isSilenceCandidate);
      // Längere Tracks bevorzugen (weniger Wiederholungen)
      items.sort((a, b) => b.duration_ms - a.duration_ms);
      if (items[0]) {
        localStorage.setItem(K_ID, items[0].id);
        localStorage.setItem(K_ID + 'Name', `${items[0].name} – ${items[0].artists?.[0]?.name || ''}`);
        return items[0].id;
      }
    } catch {
      /* nächste Suche probieren */
    }
  }
  return null;
}

export function silenceTrackName() {
  if (localStorage.getItem(K_OWN)) return 'eigener Stille-Track';
  return localStorage.getItem(K_ID + 'Name') || null;
}

export function forgetSilenceTrack() {
  localStorage.removeItem(K_ID);
  localStorage.removeItem(K_ID + 'Name');
}
