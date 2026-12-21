// Wiedergabe über Spotify Connect (die Spotify-App auf dem iPad spielt, wir steuern nur).
import { spotify, SpotifyError } from './api.js';

const K_DEVICE = 'mq.deviceId';

export class DeviceError extends Error {
  constructor(kind, message, devices = []) {
    super(message);
    this.kind = kind; // 'none' | 'choose' | 'restricted' | 'premium'
    this.devices = devices;
  }
}

export async function getDevices() {
  let data;
  try {
    data = await spotify('/me/player/devices');
  } catch (e) {
    throw translate(e);
  }
  return data?.devices ?? [];
}

export function getSavedDeviceId() {
  return localStorage.getItem(K_DEVICE);
}

export function saveDeviceId(id) {
  if (id) localStorage.setItem(K_DEVICE, id);
  else localStorage.removeItem(K_DEVICE);
}

/**
 * Wählt das Wiedergabegerät:
 * 1. das gespeicherte, wenn es in der Liste ist
 * 2. sonst ein einziges Gerät
 * 3. sonst das aktive Gerät
 * Bei mehreren ohne Entscheidung: DeviceError('choose').
 */
export function pickDevice(devices, savedId) {
  const usable = devices.filter((d) => !d.is_restricted);
  if (!devices.length) return { error: 'none' };
  if (!usable.length) return { error: 'restricted' };
  const saved = usable.find((d) => d.id === savedId);
  if (saved) return { device: saved };
  if (usable.length === 1) return { device: usable[0] };
  const active = usable.find((d) => d.is_active);
  if (active) return { device: active };
  return { error: 'choose' };
}

export async function ensureDevice() {
  const devices = await getDevices();
  const { device, error } = pickDevice(devices, getSavedDeviceId());
  if (error === 'none') throw new DeviceError('none', 'Kein Spotify-Gerät gefunden.');
  if (error === 'restricted')
    throw new DeviceError('restricted', 'Dieses Gerät lässt sich nicht fernsteuern.', devices);
  if (error === 'choose') throw new DeviceError('choose', 'Bitte Gerät auswählen.', devices);
  saveDeviceId(device.id);
  return device;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let repeatOffDone = false;

function translate(e) {
  if (e instanceof SpotifyError) {
    if (e.reason === 'SCOPE') return new DeviceError('scope', e.message);
    if (e.reason === 'PREMIUM_REQUIRED' || (e.status === 403 && /premium/i.test(e.message)))
      return new DeviceError('premium', 'Für die Steuerung braucht Spotify ein Premium-Konto.');
    if (e.status === 404 || e.reason === 'NO_ACTIVE_DEVICE')
      return new DeviceError('none', 'Die Spotify-App ist nicht erreichbar.');
  }
  return e;
}

/** Spielt genau einen Track auf dem gewählten Gerät ab. */
export async function playTrack(trackId, { positionMs = 0 } = {}) {
  const device = await ensureDevice();
  const body = { uris: [`spotify:track:${trackId}`], position_ms: positionMs };
  const play = () =>
    spotify('/me/player/play', { method: 'PUT', query: { device_id: device.id }, body });
  try {
    await play();
  } catch (e) {
    if (!(e instanceof SpotifyError) || e.status !== 404) throw translate(e);
    // Gerät ist "eingeschlafen": Wiedergabe dorthin übertragen und nochmal
    try {
      await spotify('/me/player', { method: 'PUT', body: { device_ids: [device.id], play: false } });
      await sleep(900);
      await play();
    } catch (e2) {
      saveDeviceId(null);
      throw translate(e2);
    }
  }
  if (!repeatOffDone) {
    repeatOffDone = true;
    spotify('/me/player/repeat', { method: 'PUT', query: { state: 'off', device_id: device.id } }).catch(
      () => {},
    );
  }
  return device;
}

export async function pause() {
  try {
    await spotify('/me/player/pause', { method: 'PUT', query: { device_id: getSavedDeviceId() } });
  } catch (e) {
    // Schon pausiert → Spotify meldet manchmal 403; das ist egal.
    if (!(e instanceof SpotifyError) || ![403, 404].includes(e.status)) throw translate(e);
  }
}

export async function resume() {
  try {
    await spotify('/me/player/play', { method: 'PUT', query: { device_id: getSavedDeviceId() } });
  } catch (e) {
    throw translate(e);
  }
}

/** Startet den aktuellen Song von vorn. */
export async function restart() {
  await spotify('/me/player/seek', {
    method: 'PUT',
    query: { position_ms: 0, device_id: getSavedDeviceId() },
  });
}
