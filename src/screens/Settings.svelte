<script>
  import { login, logout, isLoggedIn, getClientId, setClientId, redirectUri, scopeStatus } from '../lib/spotify/auth.js';
  import { getDevices, saveDeviceId, getSavedDeviceId, playTrack, pause } from '../lib/spotify/player.js';
  import { resolveSong } from '../lib/spotify/resolve.js';
  import { keepAwakeEnabled, setKeepAwake, getOwnSilence, setOwnSilence, findSilenceTrack, forgetSilenceTrack, silenceTrackName } from '../lib/spotify/keepalive.js';
  import { allSongs } from '../lib/songs.js';
  import { go, toast } from '../lib/ui.svelte.js';
  import Equalizer from '../components/Equalizer.svelte';

  let clientId = $state(getClientId());
  let loggedIn = $state(isLoggedIn());
  const scopes = scopeStatus();
  const scopeNames = {
    'user-read-playback-state': 'Wiedergabe lesen (Geräte finden)',
    'user-modify-playback-state': 'Wiedergabe steuern (Play/Pause)',
    'playlist-read-private': 'Eigene Playlists lesen',
    'playlist-read-collaborative': 'Gemeinsame Playlists lesen',
  };

  async function relogin() {
    logout();
    await doLogin();
  }
  let devices = $state(null);
  let selected = $state(getSavedDeviceId());
  let testing = $state(false);
  let testPlaying = $state(false);
  let busy = $state(false);

  function saveClient() {
    setClientId(clientId);
    toast('Client-ID gespeichert.');
  }

  async function doLogin() {
    saveClient();
    try {
      await login();
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function doLogout() {
    logout();
    loggedIn = false;
  }

  async function loadDevices() {
    busy = true;
    try {
      devices = await getDevices();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      busy = false;
    }
  }

  function choose(d) {
    selected = d.id;
    saveDeviceId(d.id, d.name);
  }

  let keepOn = $state(keepAwakeEnabled());
  let ownSilence = $state(getOwnSilence() ? `spotify:track:${getOwnSilence()}` : '');
  let silenceTesting = $state(false);
  let silenceName = $state(silenceTrackName());
  $effect(() => setKeepAwake(keepOn));

  function saveOwnSilence() {
    const id = setOwnSilence(ownSilence);
    toast(id ? 'Eigener Stille-Track gespeichert.' : 'Eigener Stille-Track entfernt – die App sucht selbst.');
  }

  async function testSilence() {
    silenceTesting = true;
    try {
      const id = await findSilenceTrack();
      if (!id) throw new Error('Kein Stille-Track gefunden. Bitte unten einen eigenen Link eintragen.');
      silenceName = silenceTrackName();
      await playTrack(id, { repeat: 'track' });
      testPlaying = true;
      toast('Stille läuft. Hörst du NICHTS? Perfekt. Hörst du Musik → „Anderen suchen“.');
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      silenceTesting = false;
    }
  }

  async function otherSilence() {
    forgetSilenceTrack();
    silenceName = null;
    toast('Beim nächsten Test wird ein anderer Track gesucht.');
  }

  // Testsong: ein zufälliger Song aus der Liste – Titel wird NICHT angezeigt
  async function testPlay() {
    testing = true;
    try {
      const pool = allSongs();
      const song = pool[Math.floor(Math.random() * pool.length)];
      const info = await resolveSong(song);
      if (!info) throw new Error('Testsong nicht gefunden, bitte nochmal versuchen.');
      await playTrack(info.id);
      testPlaying = true;
      toast('Läuft! Hörst du die Musik aus der Box?');
    } catch (e) {
      toast(e.message, 'error', 6000);
      loadDevices();
    } finally {
      testing = false;
    }
  }

  async function testStop() {
    await pause().catch(() => {});
    testPlaying = false;
  }

  function copy(text) {
    navigator.clipboard?.writeText(text).then(() => toast('Kopiert.'));
  }
</script>

<div class="screen">
  <div class="row"><button class="btn small" onclick={() => go('home')}>← Zurück</button></div>
  <h2 style="margin-top:16px">Einstellungen</h2>

  <section class="panel">
    <h3>1. Spotify-App (Client-ID)</h3>
    <p class="muted small">
      Aus dem Spotify Developer Dashboard. Dort muss als Redirect-URI genau diese Adresse eingetragen sein:
    </p>
    <div class="row">
      <code class="uri">{redirectUri()}</code>
      <button class="btn small" onclick={() => copy(redirectUri())}>Kopieren</button>
    </div>
    <label for="cid" style="margin-top:14px">Client-ID</label>
    <div class="row">
      <input id="cid" bind:value={clientId} placeholder="z. B. 1a2b3c…" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1" />
      <button class="btn small" onclick={saveClient}>Speichern</button>
    </div>
  </section>

  <section class="panel">
    <h3>2. Anmelden</h3>
    {#if loggedIn}
      <p><span class="badge ok">Verbunden</span></p>
      {#if scopes}
        <p class="small" style="margin-bottom:6px">Von Spotify erteilte Berechtigungen:</p>
        <ul class="scopes small">
          {#each scopes as s}
            <li>{s.ok ? '✅' : '❌'} {scopeNames[s.scope] || s.scope}</li>
          {/each}
        </ul>
        {#if scopes.some((s) => !s.ok)}
          <p class="notice small">Es fehlen Berechtigungen. Tippe auf „Neu anmelden“ und bestätige bei Spotify mit „Zustimmen“.</p>
        {/if}
      {/if}
      <div class="row">
        <button class="btn small primary" onclick={relogin}>Neu anmelden</button>
        <button class="btn small ghost" onclick={doLogout}>Abmelden</button>
      </div>
    {:else}
      <p class="muted small">
        Wichtig: Auf dem iPad die App zuerst „Zum Home-Bildschirm“ hinzufügen und dort öffnen, dann hier anmelden.
        Die Home-Bildschirm-App hat einen eigenen Speicher.
      </p>
      <button class="btn primary" onclick={doLogin} disabled={!clientId.trim()}>Mit Spotify anmelden</button>
    {/if}
  </section>

  <section class="panel">
    <h3>3. Wiedergabegerät &amp; Test</h3>
    <p class="muted small">
      Öffne die Spotify-App auf dem iPad (gleiches Konto!), starte einen Song und <strong>lass ihn laufen</strong>. Dann sofort hierher
      zurück und „Geräte suchen“. Pausiert legt iOS Spotify nach kurzer Zeit schlafen, dann fehlt das iPad in der Liste. Wähle hier einmal das iPad – die App merkt es sich und weicht nie von selbst auf Alexa o. ä. aus.
    </p>
    <div class="row">
      <button class="btn" onclick={loadDevices} disabled={!loggedIn || busy}>🔍 Geräte suchen</button>
      <a class="btn cyan" href="spotify:">Spotify öffnen</a>
    </div>
    {#if devices}
      {#if devices.length === 0}
        <p class="notice" style="margin-top:12px">Kein Gerät gefunden. Ist die Spotify-App geöffnet und mit demselben Konto angemeldet?</p>
      {:else}
        <div class="grid" style="margin-top:12px">
          {#each devices as d}
            <button class={['dev', { on: selected === d.id }]} disabled={d.is_restricted} onclick={() => choose(d)}>
              <strong>{d.name}</strong>
              <span class="muted small">{d.type}{d.is_active ? ' · aktiv' : ''}{d.is_restricted ? ' · nicht steuerbar' : ''}</span>
            </button>
          {/each}
        </div>
      {/if}
    {/if}
    <div class="row" style="margin-top:14px">
      <button class="btn primary" onclick={testPlay} disabled={!loggedIn || testing}>
        {testing ? 'Starte …' : '▶ Testsong abspielen (geheim)'}
      </button>
      {#if testPlaying}<button class="btn" onclick={testStop}>⏸ Stopp</button>{/if}
    </div>
    {#if testPlaying}
      <div style="margin-top:12px"><Equalizer /></div>
      <p class="center muted small">Hier steht absichtlich kein Titel.</p>
    {/if}
  </section>

  <section class="panel">
    <h3>iPad wach halten</h3>
    <p class="muted small">
      iOS legt Spotify schlafen, wenn die Musik länger pausiert – dann verschwindet das iPad und die Musik käme nicht mehr
      aus der Box. Deshalb spielt die App in Pausen (nach ca. 3 Sekunden) einen <strong>Stille-Track</strong> in
      Dauerschleife ab. Man hört nichts, aber Spotify bleibt wach.
    </p>
    <label class="row" style="gap:10px; margin:10px 0">
      <input type="checkbox" bind:checked={keepOn} style="width:26px;height:26px" />
      <span>Stille in Pausen abspielen (empfohlen)</span>
    </label>
    <div class="row">
      <button class="btn" onclick={testSilence} disabled={!loggedIn || silenceTesting}>🔇 Stille testen</button>
      <button class="btn ghost" onclick={otherSilence}>Anderen suchen</button>
      {#if testPlaying}<button class="btn" onclick={testStop}>⏸ Stopp</button>{/if}
    </div>
    <p class="small" style="margin-top:8px">
      {#if silenceName}✅ Stille-Track: <strong>{silenceName}</strong>
      {:else}<span class="muted">Noch kein Stille-Track gefunden – einmal auf „Stille testen“ tippen.</span>{/if}
    </p>
    <details class="small" style="margin-top:10px">
      <summary>Eigenen Stille-Track eintragen</summary>
      <p class="muted">In Spotify einen Track wie „10 Minutes of Silence“ suchen → ··· → Teilen → Link kopieren und hier einfügen.</p>
      <div class="row">
        <input type="text" bind:value={ownSilence} placeholder="https://open.spotify.com/track/…" style="flex:1" />
        <button class="btn small" onclick={saveOwnSilence}>Speichern</button>
      </div>
    </details>
  </section>

  <section class="panel">
    <h3>Titel geheim halten – iPad-Tipps</h3>
    <ul class="small">
      <li><strong>Autoplay aus:</strong> Spotify-App → Einstellungen → Wiedergabe → „Autoplay“ ausschalten. Sonst läuft nach dem Song etwas Neues.</li>
      <li><strong>Nicht sperren:</strong> Die App hält das Display während des Spiels wach. Sicherer: Einstellungen → Anzeige &amp; Helligkeit → Automatische Sperre → „Nie“.</li>
      <li><strong>Sperrbildschirm &amp; Kontrollzentrum</strong> zeigen Titel und Cover – das steuert iOS, nicht diese App. Nicht hineinwischen!</li>
      <li><strong>Geführter Zugriff</strong> (Bedienungshilfen) sperrt das iPad auf diese App – so wechselt niemand versehentlich zu Spotify.</li>
      <li>Andere Handys mit demselben Spotify-Konto zeigen „Läuft auf iPad“ mit Titel an.</li>
    </ul>
  </section>
</div>

<style>
  section {
    margin-bottom: 18px;
  }
  .uri {
    background: rgba(0, 0, 0, 0.4);
    padding: 10px 14px;
    border-radius: 12px;
    border: 1px solid var(--line);
    word-break: break-all;
    flex: 1;
    font-size: 0.95rem;
  }
  .dev {
    display: grid;
    text-align: left;
    padding: 14px 18px;
    border-radius: 16px;
    border: 2px solid var(--line);
    background: rgba(255, 255, 255, 0.04);
  }
  .dev.on {
    border-color: var(--cyan);
    box-shadow: 0 0 16px rgba(34, 230, 255, 0.4);
  }
  .scopes {
    list-style: none;
    padding: 0;
    margin: 0 0 12px;
  }
  ul li {
    margin-bottom: 8px;
  }
</style>
