// Steuert die Wiedergabe einer Runde und hält den Status für die Oberfläche bereit.
// Wichtig: Hier landen nie Titel/Interpret in der Oberfläche – nur Status-Infos.
import { playTrack, pause, resume, restart, DeviceError } from './spotify/player.js';
import { resolveSong } from './spotify/resolve.js';
import { isLoggedIn } from './spotify/auth.js';
import { keepAwakeEnabled, findSilenceTrack } from './spotify/keepalive.js';

export const playback = $state({
  status: 'idle', // idle | loading | playing | paused | error
  error: null, // { kind, message, devices }
  songId: null,
  deviceName: null,
  startedAt: 0,
  // Wachhalten in Pausen: off | waiting | active | missing (kein Stille-Track) | failed
  keepAlive: 'off',
});

// Nach so vielen Sekunden Pause startet die Stille, damit das iPad nicht einschläft
const KEEPALIVE_AFTER_MS = 3000;

let token = 0;
let trackId = null; // aktueller Song-Track
let posMs = 0; // bis zur Pause gehörte Zeit
let playingSince = 0;
let silent = false; // läuft gerade der Stille-Track?
let keepTimer = null;

function clearKeep() {
  clearTimeout(keepTimer);
  keepTimer = null;
}

function fail(e) {
  playback.status = 'error';
  playback.error = {
    kind: e.kind || 'other',
    message: e.message || 'Unbekannter Fehler',
    devices: e.devices || [],
  };
}

export async function startSong(song) {
  const my = ++token;
  clearKeep();
  playback.status = 'loading';
  playback.error = null;
  playback.songId = song.id;
  try {
    if (!isLoggedIn()) throw new DeviceError('login', 'Nicht bei Spotify angemeldet.');
    const info = await resolveSong(song);
    if (my !== token) return false;
    if (!info) {
      throw new DeviceError('notfound', 'Diesen Song gibt es bei Spotify nicht (oder er wurde nicht gefunden).');
    }
    const device = await playTrack(info.id, { repeat: 'off' });
    if (my !== token) return false;
    trackId = info.id;
    posMs = 0;
    playingSince = Date.now();
    silent = false;
    playback.deviceName = device.name;
    playback.keepAlive = 'off';
    playback.status = 'playing';
    playback.startedAt = Date.now();
    return true;
  } catch (e) {
    if (my !== token) return false;
    fail(e);
    return false;
  }
}

/** Stille in Dauerschleife – hält Spotify auf dem iPad wach. */
async function startSilence(my) {
  if (!keepAwakeEnabled()) return;
  try {
    const id = await findSilenceTrack();
    if (my !== token || playback.status !== 'paused') return;
    if (!id) {
      playback.keepAlive = 'missing';
      return;
    }
    await playTrack(id, { repeat: 'track' });
    if (my !== token) return;
    silent = true;
    playback.keepAlive = 'active';
  } catch (e) {
    console.warn('Stille konnte nicht gestartet werden', e);
    if (my === token) playback.keepAlive = 'failed';
  }
}

export async function pauseSong() {
  const my = ++token;
  clearKeep();
  if (playback.status === 'idle') return;
  const was = playback.status;
  if (was === 'playing' && !silent) posMs += Date.now() - playingSince;
  playback.status = 'paused';
  try {
    if (!silent) await pause();
  } catch (e) {
    if (was === 'playing') console.warn('Pause fehlgeschlagen', e);
  }
  if (my === token && trackId && keepAwakeEnabled()) {
    playback.keepAlive = 'waiting';
    keepTimer = setTimeout(() => startSilence(my), KEEPALIVE_AFTER_MS);
  }
}

export async function resumeSong() {
  const my = ++token;
  clearKeep();
  try {
    if (silent && trackId) {
      await playTrack(trackId, { positionMs: posMs, repeat: 'off' });
      silent = false;
    } else {
      await resume();
    }
    if (my !== token) return;
    playingSince = Date.now();
    playback.keepAlive = 'off';
    playback.status = 'playing';
  } catch (e) {
    fail(e);
  }
}

export async function restartSong() {
  clearKeep();
  try {
    if (silent && trackId) {
      ++token;
      await playTrack(trackId, { repeat: 'off' });
      silent = false;
    } else {
      await restart();
      if (playback.status === 'paused') await resume();
    }
    posMs = 0;
    playingSince = Date.now();
    playback.status = 'playing';
  } catch {
    /* nicht schlimm */
  }
}

/** Spiel verlassen: Musik richtig anhalten, keine Stille mehr. */
export function resetPlayback() {
  token++;
  clearKeep();
  if (silent) pause().catch(() => {});
  silent = false;
  trackId = null;
  playback.status = 'idle';
  playback.keepAlive = 'off';
  playback.error = null;
  playback.songId = null;
}
