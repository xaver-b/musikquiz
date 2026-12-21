<script>
  import { saveDeviceId } from '../lib/spotify/player.js';
  import { go } from '../lib/ui.svelte.js';

  // error: { kind, message, devices }
  let { error, onretry, onskip } = $props();

  function choose(d) {
    saveDeviceId(d.id, d.name);
    onretry?.();
  }
  const icon = (d) => (d.type === 'Tablet' ? '📱' : d.type === 'Speaker' ? '🔊' : d.type === 'Computer' ? '💻' : '🎵');
  const others = $derived((error.devices || []).filter((d) => !d.is_restricted));

  // Spotify wecken: Die App öffnet Spotify (das geht auf dem iPad nur im Vordergrund).
  // Sobald man zurück in die App wechselt, wird automatisch nochmal abgespielt.
  let waking = $state(false);
  function wake() {
    waking = true;
    location.href = 'spotify:';
  }
  $effect(() => {
    if (!waking) return;
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        waking = false;
        setTimeout(() => onretry?.(), 600);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  });
</script>

<div class="panel help">
  {#if error.kind === 'notfound'}
    <h3>Song nicht gefunden</h3>
    <p>{error.message} Er wird ohne Wertung übersprungen.</p>
    <div class="row"><button class="btn primary" onclick={onskip}>Nächster Song</button></div>
  {:else if error.kind === 'login'}
    <h3>Nicht mit Spotify verbunden</h3>
    <p>Bitte zuerst in den Einstellungen bei Spotify anmelden.</p>
    <div class="row"><button class="btn primary" onclick={() => go('settings')}>Zu den Einstellungen</button></div>
  {:else if error.kind === 'scope'}
    <h3>Spotify-Berechtigung fehlt</h3>
    <p>{error.message}</p>
    <div class="row"><button class="btn primary" onclick={() => go('settings')}>Zu den Einstellungen</button></div>
  {:else if error.kind === 'premium'}
    <h3>Spotify Premium nötig</h3>
    <p>Die Fernsteuerung funktioniert nur mit einem Premium-Konto.</p>
  {:else if error.kind === 'asleep'}
    <h3>📱 Spotify auf dem iPad schläft</h3>
    <p>{error.message}</p>
    <button class="btn primary big block wake" onclick={wake}>🔔 Spotify wecken</button>
    <ol class="steps small">
      <li>Tippe auf <strong>„Spotify wecken“</strong>. Spotify öffnet sich.</li>
      <li>Sofort wieder zurück in diese App wechseln (am Rand nach oben wischen oder App-Umschalter).</li>
      <li>Der Song startet dann <strong>von selbst</strong>.</li>
    </ol>
    <p class="small muted">
      Ganz im Hintergrund öffnen geht leider nicht – iOS erlaubt einer Web-App nicht, andere Apps unsichtbar zu starten.
      Die App weicht nie von selbst auf Alexa oder den PC aus.
    </p>
    {#if others.length}
      <details class="small">
        <summary>Stattdessen auf einem anderen Gerät spielen</summary>
        <div class="grid" style="margin-top:8px">
          {#each others as d}
            <button class="btn small block" onclick={() => choose(d)}>{icon(d)} {d.name}</button>
          {/each}
        </div>
      </details>
    {/if}
  {:else if error.kind === 'choose'}
    <h3>Auf welchem Gerät soll die Musik laufen?</h3>
    <p class="muted">Wähle das iPad (die Spotify-App, die mit der Box verbunden ist).</p>
    <div class="grid">
      {#each error.devices.filter((d) => !d.is_restricted) as d}
        <button class="btn block" onclick={() => choose(d)}>
          {icon(d)} {d.name}
        </button>
      {/each}
    </div>
  {:else}
    <h3>Spotify-App nicht erreichbar</h3>
    <p class="muted">{error.message}</p>
    <ol class="steps">
      <li>Box per Bluetooth mit dem iPad verbinden.</li>
      <li>
        Die <strong>Spotify-App</strong> auf dem iPad öffnen (gleiches Konto wie hier).
        <a href="spotify:" class="btn small cyan" style="margin-left:8px">Spotify öffnen</a>
      </li>
      <li>Dort irgendeinen Song starten und <strong>laufen lassen</strong> (nicht pausieren – sonst legt iOS Spotify schlafen und das iPad verschwindet aus der Liste).</li>
      <li>Prüfen: In der Spotify-App muss <strong>dasselbe Konto</strong> angemeldet sein wie hier in der App.</li>
      <li>Zurück zu dieser App wechseln und auf „Nochmal versuchen“ tippen.</li>
    </ol>
    <p class="small muted">
      Tipp: Spotify schläft nach einigen Minuten ohne Musik ein. Dann einfach Schritt 2–4 wiederholen.
    </p>
  {/if}
  {#if error.kind !== 'notfound'}
    <div class="row" style="margin-top:12px">
      <button class="btn primary" onclick={onretry}>Nochmal versuchen</button>
      {#if onskip}<button class="btn ghost" onclick={onskip}>Song überspringen</button>{/if}
    </div>
  {/if}
</div>

<style>
  .wake {
    margin: 10px 0 14px;
  }
  .help {
    max-width: 680px;
    margin: 0 auto;
    text-align: left;
  }
</style>
