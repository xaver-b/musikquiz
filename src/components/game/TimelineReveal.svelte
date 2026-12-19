<script>
  import FlipCard from '../FlipCard.svelte';
  import TimelineBoard from './TimelineBoard.svelte';
  import { store, currentSong, activePlayer, continueTimeline } from '../../lib/game/state.svelte.js';
  import { pauseSong, resetPlayback } from '../../lib/playback.svelte.js';

  const g = $derived(store.game);
  const song = $derived(currentSong());
  const p = $derived(activePlayer());
  let flipped = $state(false);
  $effect(() => {
    const t = setTimeout(() => (flipped = true), 150);
    return () => clearTimeout(t);
  });

  function next() {
    pauseSong();
    resetPlayback();
    continueTimeline();
  }
</script>

<section class="grid" style="gap:24px">
  <FlipCard {song} {flipped} compact />
  <div class={['verdict', { ok: g.current.correct }]}>
    {#if g.current.correct}
      ✓ Richtig! {p.name} behält die Karte.
    {:else}
      ✗ Leider falsch – die Karte ist weg.
    {/if}
  </div>
  <TimelineBoard player={p} highlight={g.current.correct ? song.id : null} showTitles />
  <p class="center muted">Ziel: {g.setup.timelineGoal} Karten</p>
  <div class="row" style="justify-content:center">
    <button class="btn primary big" onclick={next}>Nächster Spieler ▶</button>
  </div>
</section>

<style>
  .verdict {
    text-align: center;
    font-family: var(--display);
    font-size: clamp(1.4rem, 4vw, 2.2rem);
    color: var(--red);
    text-shadow: 0 0 16px rgba(255, 77, 109, 0.7);
    animation: pop 0.5s cubic-bezier(0.2, 1.5, 0.4, 1) 0.8s both;
  }
  .verdict.ok {
    color: var(--lime);
    text-shadow: 0 0 16px rgba(182, 255, 59, 0.7);
  }
  @keyframes pop {
    from {
      transform: scale(0.4);
      opacity: 0;
    }
  }
</style>
