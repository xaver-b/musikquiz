<script>
  import { onMount, onDestroy } from 'svelte';
  import Equalizer from '../components/Equalizer.svelte';
  import FlipCard from '../components/FlipCard.svelte';
  import DeviceHelp from '../components/DeviceHelp.svelte';
  import { allSongs } from '../lib/songs.js';
  import { drawRandom, loadPlayed, savePlayed, loadSnippet, loadFilter, filterSongs } from '../lib/deck.js';
  import { playback, startSong, pauseSong, resumeSong, restartSong, resetPlayback } from '../lib/playback.svelte.js';
  import { go, toast, keepAwake } from '../lib/ui.svelte.js';

  // Nur Songs aus der Auswahl (Jahrzehnte, Genres, Sprache); ist sie leer, alle.
  const picked = filterSongs(allSongs(), loadFilter());
  const songs = picked.length ? picked : allSongs();
  const byId = new Map(songs.map((s) => [s.id, s]));
  const snippet = loadSnippet(); // Sekunden, 0 = ganzer Song
  const timed = snippet > 0;

  let song = $state(null);
  let number = $state(0);
  let phase = $state('playing'); // 'playing' | 'card'
  let flipped = $state(false);
  let remaining = $state(0);
  let timer = null;

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  function tick() {
    remaining -= 1;
    if (remaining <= 0) {
      stopTimer();
      pauseSong();
      phase = 'card';
      flipped = false;
    }
  }

  function startTimer() {
    stopTimer();
    if (timed && remaining > 0) timer = setInterval(tick, 1000);
  }

  async function begin() {
    stopTimer();
    const current = song;
    const ok = await startSong(current);
    if (ok && song === current && timed) {
      remaining = snippet;
      startTimer();
    }
  }

  function next() {
    stopTimer();
    const r = drawRandom(
      songs.map((s) => s.id),
      loadPlayed(),
    );
    savePlayed(r.played);
    if (r.reshuffled) toast('Alle Songs der Auswahl gespielt – neu gemischt!');
    song = byId.get(r.id);
    number += 1;
    phase = 'playing';
    flipped = false;
    begin();
  }

  function flipNow() {
    stopTimer();
    pauseSong();
    phase = 'card';
    flipped = true;
  }

  function togglePause() {
    if (playback.status === 'playing') {
      pauseSong();
      stopTimer();
    } else if (playback.status === 'paused') {
      resumeSong();
      if (phase === 'playing') startTimer();
    }
  }

  function toggleMusic() {
    if (playback.status === 'playing') pauseSong();
    else if (playback.status === 'paused') resumeSong();
  }

  function leave() {
    stopTimer();
    pauseSong();
    resetPlayback();
    go('home');
  }

  onMount(() => {
    keepAwake(true);
    next();
    return () => keepAwake(false);
  });
  onDestroy(stopTimer);

  const canControl = $derived(['playing', 'paused'].includes(playback.status));
</script>

<div class="screen play">
  <header class="top row">
    <button class="btn small" onclick={leave}>← Start</button>
    <span class="spacer"></span>
    <span class="muted">Song {number}</span>
  </header>

  {#if playback.status === 'error'}
    <DeviceHelp error={playback.error} onretry={begin} onskip={next} />
  {:else if song}
    {#if phase === 'playing'}
      <section class="stage">
        <Equalizer playing={playback.status === 'playing'} />
        <p class="state">
          {#if playback.status === 'loading'}
            Song wird gestartet …
          {:else if playback.status === 'paused'}
            Pausiert
          {:else if timed}
            <span class="secs">{remaining}</span> Sekunden
          {:else}
            Hört gut zu!
          {/if}
        </p>
        {#if playback.status === 'paused' && timed}
          <p class="state"><span class="secs">{remaining}</span> Sekunden</p>
        {/if}
      </section>

      <div class="actions">
        <button class="btn primary big" onclick={flipNow}>Karte umdrehen</button>
      </div>
      <div class="controls row">
        <button class="btn small" onclick={togglePause} disabled={!canControl}>
          {playback.status === 'paused' ? '▶ Weiter' : '⏸ Pause'}
        </button>
        <button class="btn small" onclick={restartSong} disabled={!canControl}>⟲ Von vorn</button>
        <button class="btn small ghost" onclick={next}>Song überspringen</button>
      </div>
    {:else}
      <FlipCard {song} {flipped} onflip={() => (flipped = true)} />
      <div class="actions col">
        {#if !flipped}
          <button class="btn primary big" onclick={() => (flipped = true)}>Karte umdrehen</button>
        {:else}
          <button class="btn small" onclick={toggleMusic} disabled={!canControl}>
            {playback.status === 'playing' ? '⏸ Musik pausieren' : '▶ Weiterhören'}
          </button>
          <button class="btn primary big" onclick={next}>Nächster Song ▶</button>
        {/if}
      </div>
      {#if playback.keepAlive === 'active'}
        <p class="keep small muted">🔇 Stille läuft – Spotify bleibt wach</p>
      {:else if playback.keepAlive === 'missing' || playback.keepAlive === 'failed'}
        <p class="keep small warn">⚠ Kein Stille-Track – Spotify kann einschlafen. In den Einstellungen „Stille testen“.</p>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .top {
    margin-bottom: 18px;
    flex-wrap: nowrap;
  }
  .stage {
    text-align: center;
    padding-top: 10px;
  }
  .state {
    font-size: 1.4rem;
    font-weight: 700;
    margin-top: 16px;
    color: var(--muted);
  }
  .secs {
    font-family: var(--display);
    font-size: 4rem;
    color: var(--yellow);
    text-shadow: 0 0 18px rgba(255, 225, 77, 0.7);
    vertical-align: middle;
  }
  .actions {
    display: flex;
    justify-content: center;
    margin: 22px 0;
  }
  .actions.col {
    flex-direction: column;
    align-items: center;
    gap: 14px;
  }
  .keep {
    text-align: center;
  }
  .warn {
    color: var(--yellow);
  }
  .controls {
    justify-content: center;
  }
</style>
