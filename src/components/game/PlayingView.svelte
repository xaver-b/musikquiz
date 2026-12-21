<script>
  import { onDestroy } from 'svelte';
  import Equalizer from '../Equalizer.svelte';
  import DeviceHelp from '../DeviceHelp.svelte';
  import TimelineBoard from './TimelineBoard.svelte';
  import { categoryById } from '../../lib/game/bingo.js';
  import { store, currentSong, setPhase, skipSong, activePlayer, chooseSlot, revealTimeline } from '../../lib/game/state.svelte.js';
  import { playback, startSong, pauseSong, resumeSong, restartSong } from '../../lib/playback.svelte.js';

  const g = $derived(store.game);
  const mode = $derived(g.setup.mode);
  const timed = $derived(mode === 'schnell' || mode === 'bingo');
  const songId = $derived(g.current.songId);
  const cat = $derived(g.current.category ? categoryById[g.current.category] : null);

  let remaining = $state(0);
  let timer = null;

  function stopTimer() {
    clearInterval(timer);
    timer = null;
  }

  async function begin() {
    stopTimer();
    const ok = await startSong(currentSong());
    if (ok && timed) {
      remaining = g.setup.snippet;
      timer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          stopTimer();
          pauseSong();
          setPhase('reveal');
        }
      }, 1000);
    }
  }

  // Bei jedem neuen Song automatisch starten
  let lastStarted = null;
  $effect(() => {
    if (songId && songId !== lastStarted) {
      lastStarted = songId;
      begin();
    }
  });

  onDestroy(stopTimer);

  function stopp() {
    stopTimer();
    pauseSong();
    setPhase('countdown');
  }

  function revealNow() {
    stopTimer();
    pauseSong();
    setPhase('reveal');
  }

  function togglePause() {
    if (playback.status === 'playing') {
      pauseSong();
      stopTimer();
    } else if (playback.status === 'paused') {
      resumeSong();
      if (timed && remaining > 0 && !timer) {
        timer = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            stopTimer();
            pauseSong();
            setPhase('reveal');
          }
        }, 1000);
      }
    }
  }

  function placeAndReveal() {
    stopTimer();
    pauseSong();
    revealTimeline();
  }
</script>

<section class="playing">
  {#if playback.status === 'error'}
    <DeviceHelp error={playback.error} onretry={begin} onskip={() => skipSong()} />
  {:else}
    <div class="stage">
      {#if mode === 'bingo' && cat}
        <p class="catline" style="--c:{cat.color}">{cat.label}</p>
      {/if}
      <Equalizer playing={playback.status === 'playing'} />
      <p class="state">
        {#if playback.status === 'loading'}
          Song wird gestartet …
        {:else if playback.status === 'paused'}
          Pausiert
        {:else if timed}
          <span class="secs">{remaining}</span> Sekunden
        {:else if mode === 'zeitleiste'}
          <span style="color:{activePlayer().color}">{activePlayer().name}</span> ist dran
        {:else}
          Hört gut zu und schreibt mit!
        {/if}
      </p>
    </div>

    {#if mode === 'zeitleiste'}
      <TimelineBoard
        player={activePlayer()}
        selectable
        selected={g.current.slot}
        onselect={(s) => chooseSlot(s)}
      />
      <div class="actions">
        <button class="btn primary big" disabled={g.current.slot === null} onclick={placeAndReveal}>
          Hier einordnen &amp; aufdecken
        </button>
      </div>
    {:else if !timed}
      <div class="actions">
        <button class="stopp" onclick={stopp} disabled={playback.status === 'loading'}>
          <span>STOPP!</span>
        </button>
      </div>
    {/if}

    <div class="controls row">
      <button class="btn small" onclick={togglePause} disabled={!['playing', 'paused'].includes(playback.status)}>
        {playback.status === 'paused' ? '▶ Weiter' : '⏸ Pause'}
      </button>
      <button class="btn small" onclick={restartSong} disabled={!['playing', 'paused'].includes(playback.status)}>
        ⟲ Von vorn
      </button>
      {#if mode !== 'zeitleiste'}
        <button class="btn small ghost" onclick={revealNow}>{timed ? 'Sofort aufdecken' : 'Ohne Stopp aufdecken'}</button>
      {/if}
      <button class="btn small ghost" onclick={() => skipSong()}>Song überspringen</button>
    </div>
  {/if}
</section>

<style>
  .playing {
    display: grid;
    gap: 22px;
    padding-top: 10px;
  }
  .stage {
    text-align: center;
  }
  .catline {
    font-family: var(--display);
    font-size: clamp(1.4rem, 4.5vw, 2rem);
    color: var(--c);
    text-shadow: 0 0 18px var(--c);
    margin-bottom: 10px;
  }
  .state {
    font-size: 1.4rem;
    font-weight: 700;
    margin-top: 16px;
    color: var(--muted);
  }
  .secs {
    font-family: var(--display);
    font-size: 3rem;
    color: var(--yellow);
    text-shadow: 0 0 18px rgba(255, 225, 77, 0.7);
    vertical-align: middle;
  }
  .actions {
    display: flex;
    justify-content: center;
  }
  .stopp {
    width: clamp(220px, 38vw, 340px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #ff7a9a, #ff1f4b 45%, #b0002a);
    border: 6px solid rgba(255, 255, 255, 0.85);
    box-shadow:
      0 0 0 10px rgba(255, 31, 75, 0.25),
      0 0 60px rgba(255, 31, 75, 0.9),
      inset 0 -12px 30px rgba(0, 0, 0, 0.35);
    animation: pulse 1.4s ease-in-out infinite;
  }
  .stopp span {
    font-family: var(--display);
    font-size: clamp(2.4rem, 7vw, 3.8rem);
    color: #fff;
    text-shadow: 0 3px 0 rgba(0, 0, 0, 0.3);
  }
  .stopp:active {
    transform: scale(0.94);
  }
  .stopp:disabled {
    opacity: 0.5;
    animation: none;
  }
  .controls {
    justify-content: center;
  }
  @keyframes pulse {
    0%,
    100% {
      box-shadow:
        0 0 0 10px rgba(255, 31, 75, 0.25),
        0 0 50px rgba(255, 31, 75, 0.8),
        inset 0 -12px 30px rgba(0, 0, 0, 0.35);
    }
    50% {
      box-shadow:
        0 0 0 22px rgba(255, 31, 75, 0.12),
        0 0 90px rgba(255, 31, 75, 1),
        inset 0 -12px 30px rgba(0, 0, 0, 0.35);
    }
  }
</style>
