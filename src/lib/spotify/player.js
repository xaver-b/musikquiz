// Wiedergabe über Spotify Connect (die Spotify-App auf dem iPad spielt, wir steuern nur).
import { spotify, SpotifyError } from './api.js';

const K_DEVICE = 'mq.deviceId';
const K_DEVICE_NAME = 'mq.deviceName';

export class DeviceError extends Error {
  constructor(kind, message, devices = []) {
    super(message);
    this.kind = kind; // 'none' | 'asleep' | 'choose' | 'restricted' | 'premium' | 'scope'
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

export function getSavedDeviceName() {
  return localStorage.getItem(K_DEVICE_NAME);
}

export function saveDeviceId(id, name) {
  if (id) {
    localStorage.setItem(K_DEVICE, id);
    if (name) localStorage.setItem(K_DEVICE_NAME, name);
  } else {
    localStorage.removeItem(K_DEVICE);
    localStorage.removeItem(K_DEVICE_NAME);
  }
}

const MOBILE = ['Tablet', 'Smartphone'];

/**
 * Wählt das Wiedergabegerät – wechselt aber NIE von selbst auf ein anderes Gerät:
 * 1. das gespeicherte, wenn es in der Liste ist
 * 2. gespeichertes Gerät fehlt → 'asleep' (iPad ist eingeschlafen; nicht auf Alexa & Co. ausweichen!)
 * 3. noch nichts gespeichert: genau ein iPad/Handy → das; sonst auswählen lassen
 */
export function pickDevice(devices, savedId) {
  const usable = devices.filter((d) => !d.is_restricted);
  const saved = usable.find((d) => d.id === savedId);
  if (saved) return { device: saved };
  if (savedId) return { error: 'asleep' };
  if (!devices.length) return { error: 'none' };
  if (!usable.length) return { error: 'restricted' };
  const mobile = usable.filter((d) => MOBILE.includes(d.type));
  if (mobile.length === 1) return { device: mobile[0] };
  return { error: 'choose' };
}

export async function ensureDevice() {
  const devices = await getDevices();
  const savedId = getSavedDeviceId();
  const { device, error } = pickDevice(devices, savedId);
  if (error === 'asleep')
    throw new DeviceError('asleep', `„${getSavedDeviceName() || 'Dein iPad'}“ ist für Spotify gerade nicht erreichbar.`, devices);
  if (error === 'none') throw new DeviceError('none', 'Kein Spotify-Gerät gefunden.');
  if (error === 'restricted')
    throw new DeviceError('restricted', 'Dieses Gerät lässt sich nicht fernsteuern.', devices);
  if (error === 'choose') throw new DeviceError('choose', 'Bitte Gerät auswählen.', devices);
  saveDeviceId(device.id, device.name);
  return device;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let repeatState = null;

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

/** Spielt genau einen Track auf dem gewählten Gerät ab (repeat: 'off' oder 'track'). */
export async function playTrack(trackId, { positionMs = 0, repeat = 'off' } = {}) {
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
      // Gerät NICHT vergessen – sonst würde beim nächsten Mal Alexa & Co. gewählt
      const err = translate(e2);
      if (err instanceof DeviceError && err.kind === 'none')
        throw new DeviceError('asleep', `„${device.name}“ ist für Spotify gerade nicht erreichbar.`);
      throw err;
    }
  }
  if (repeatState !== repeat) {
    repeatState = repeat;
    spotify('/me/player/repeat', { method: 'PUT', query: { state: repeat, device_id: device.id } }).catch(() => {
      repeatState = null;
    });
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
