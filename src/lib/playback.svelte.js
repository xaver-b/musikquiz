// Steuert die Wiedergabe einer Runde und hält den Status für die Oberfläche bereit.
// Wichtig: Hier landen nie Titel/Interpret in der Oberfläche – nur Status-Infos.
import { playTrack, pause, resume, restart, DeviceError } from './spotify/player.js';
import { resolveSong } from './spotify/resolve.js';
import { isLoggedIn } from './spotify/auth.js';

export const playback = $state({
  status: 'idle', // idle | loading | playing | paused | error
  error: null, // { kind, message, devices }
  songId: null,
  deviceName: null,
  startedAt: 0,
});

let token = 0;

export async function startSong(song) {
  const my = ++token;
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
    const device = await playTrack(info.id);
    if (my !== token) return false;
    playback.deviceName = device.name;
    playback.status = 'playing';
    playback.startedAt = Date.now();
    return true;
  } catch (e) {
    if (my !== token) return false;
    playback.status = 'error';
    playback.error = {
      kind: e.kind || 'other',
      message: e.message || 'Unbekannter Fehler',
      devices: e.devices || [],
    };
    return false;
  }
}

export async function pauseSong() {
  token++;
  if (playback.status === 'idle') return;
  const was = playback.status;
  playback.status = 'paused';
  try {
    await pause();
  } catch (e) {
    if (was === 'playing') console.warn('Pause fehlgeschlagen', e);
  }
}

export async function resumeSong() {
  try {
    await resume();
    playback.status = 'playing';
  } catch (e) {
    playback.status = 'error';
    playback.error = { kind: e.kind || 'other', message: e.message, devices: [] };
  }
}

export async function restartSong() {
  try {
    await restart();
    if (playback.status === 'paused') await resume();
    playback.status = 'playing';
  } catch {
    /* nicht schlimm */
  }
}

export function resetPlayback() {
  token++;
  playback.status = 'idle';
  playback.error = null;
  playback.songId = null;
}
