<script>
  import FlipCard from '../FlipCard.svelte';
  import { currentSong, nextRound } from '../../lib/game/state.svelte.js';
  import { playback, pauseSong, resumeSong } from '../../lib/playback.svelte.js';

  const song = $derived(currentSong());
  let flipped = $state(false);

  function toggleMusic() {
    if (playback.status === 'playing') pauseSong();
    else resumeSong();
  }
</script>

<section class="reveal">
  <FlipCard {song} {flipped} bingo onflip={() => (flipped = true)} />

  <div class="row center-row">
    {#if !flipped}
      <button class="btn primary big" onclick={() => (flipped = true)}>Karte umdrehen</button>
    {:else}
      <button class="btn small" onclick={toggleMusic}>
        {playback.status === 'playing' ? '⏸ Musik pausieren' : '▶ Weiterhören'}
      </button>
      <button class="btn cyan big" onclick={() => nextRound()}>Nächster Song ▶</button>
    {/if}
  </div>
</section>

<style>
  .reveal {
    display: grid;
    gap: 22px;
  }
  .center-row {
    justify-content: center;
  }
</style>
