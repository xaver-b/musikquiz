// Spotify-Login: Authorization Code Flow mit PKCE (ohne Server, ohne Client-Secret).
import { CLIENT_ID as DEFAULT_CLIENT_ID } from '../../config.js';

const AUTH_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';

export const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'playlist-read-private',
  'playlist-read-collaborative',
];

const K = {
  clientId: 'mq.clientId',
  token: 'mq.token',
  verifier: 'mq.pkceVerifier',
  state: 'mq.pkceState',
};

/** Redirect-URI = Adresse der App (Ordner), z. B. https://name.github.io/musikquiz/ */
export function redirectUri() {
  return new URL(import.meta.env.BASE_URL, location.origin).href;
}

export function getClientId() {
  return localStorage.getItem(K.clientId) || DEFAULT_CLIENT_ID || '';
}

export function setClientId(id) {
  const clean = (id || '').trim();
  if (clean) localStorage.setItem(K.clientId, clean);
  else localStorage.removeItem(K.clientId);
}

function randomString(len = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

async function challengeFrom(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/** Leitet zu Spotify weiter. */
export async function login() {
  const clientId = getClientId();
  if (!clientId) throw new Error('Bitte zuerst die Client-ID in den Einstellungen eintragen.');
  const verifier = randomString(64);
  const state = randomString(16);
  localStorage.setItem(K.verifier, verifier);
  localStorage.setItem(K.state, state);
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SCOPES.join(' '),
    redirect_uri: redirectUri(),
    code_challenge_method: 'S256',
    // Zustimmungsseite immer zeigen, damit alle Berechtigungen neu erteilt werden
    show_dialog: 'true',
    code_challenge: await challengeFrom(verifier),
    state,
  });
  location.assign(`${AUTH_URL}?${params}`);
}

function saveToken(data) {
  const old = readToken();
  const token = {
    access: data.access_token,
    // Spotify schickt nicht immer einen neuen Refresh-Token mit
    refresh: data.refresh_token || old?.refresh,
    expires: Date.now() + (data.expires_in - 60) * 1000,
    scope: data.scope,
  };
  localStorage.setItem(K.token, JSON.stringify(token));
  return token;
}

function readToken() {
  try {
    return JSON.parse(localStorage.getItem(K.token));
  } catch {
    return null;
  }
}

async function tokenRequest(body) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error_description || data.error || `Token-Fehler ${res.status}`);
    err.code = data.error;
    throw err;
  }
  return saveToken(data);
}

/**
 * Nach der Rückkehr von Spotify: ?code=… gegen Token tauschen.
 * Gibt { handled, error } zurück und räumt die Adresszeile auf.
 */
export async function handleRedirect() {
  const url = new URL(location.href);
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');
  if (!code && !error) return { handled: false };

  const clean = () => history.replaceState(null, '', redirectUri());
  if (error) {
    clean();
    return { handled: true, error: error === 'access_denied' ? 'Anmeldung abgebrochen.' : error };
  }
  if (url.searchParams.get('state') !== localStorage.getItem(K.state)) {
    clean();
    return {
      handled: true,
      error:
        'Die Anmeldung kam in einem anderen Fenster an. Bitte in der App selbst (vom Home-Bildschirm) erneut anmelden.',
    };
  }
  try {
    await tokenRequest({
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri(),
      client_id: getClientId(),
      code_verifier: localStorage.getItem(K.verifier),
    });
    return { handled: true };
  } catch (e) {
    return { handled: true, error: e.message };
  } finally {
    localStorage.removeItem(K.verifier);
    localStorage.removeItem(K.state);
    clean();
  }
}

let refreshing = null;

/** Gültiger Access-Token (erneuert sich bei Bedarf selbst) oder null. */
export async function getAccessToken({ forceRefresh = false } = {}) {
  const t = readToken();
  if (!t) return null;
  if (!forceRefresh && t.access && Date.now() < t.expires) return t.access;
  if (!t.refresh) return null;
  refreshing ??= tokenRequest({
    grant_type: 'refresh_token',
    refresh_token: t.refresh,
    client_id: getClientId(),
  })
    .then((n) => n.access)
    .catch((e) => {
      if (e.code === 'invalid_grant') logout();
      throw e;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

/** Welche der benötigten Berechtigungen hat Spotify tatsächlich erteilt? */
export function scopeStatus() {
  const t = readToken();
  if (!t) return null;
  const granted = new Set((t.scope || '').split(/\s+/).filter(Boolean));
  return SCOPES.map((s) => ({ scope: s, ok: granted.has(s) }));
}

export function missingScopes() {
  return (scopeStatus() || []).filter((s) => !s.ok).map((s) => s.scope);
}

export function isLoggedIn() {
  return !!readToken()?.refresh;
}

export function logout() {
  localStorage.removeItem(K.token);
}
