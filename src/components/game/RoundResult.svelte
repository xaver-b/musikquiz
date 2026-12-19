<script>
  import { store, currentSong, checkEnd, standings } from '../../lib/game/state.svelte.js';
  import { resetPlayback, pauseSong } from '../../lib/playback.svelte.js';

  const g = $derived(store.game);
  const song = $derived(currentSong());
  const list = $derived(standings());
  const lastRound = $derived(
    (g.setup.end.type === 'rounds' && g.round >= g.setup.end.rounds) ||
      (g.setup.end.type === 'target' && g.players.some((p) => p.score >= g.setup.end.target)) ||
      !g.deck.length,
  );

  function next() {
    pauseSong();
    resetPlayback();
    checkEnd();
  }
</script>

<section class="result">
  <h2 class="center">Runde {g.round}</h2>
  <p class="center muted">{song.title} – {song.artist} ({song.year})</p>
  <div class="list">
    {#each list as p, i (p.id)}
      {const r = $derived(g.current.results[p.id])}
      <div class="item" style="--c:{p.color}; animation-delay:{i * 0.08}s">
        <span class="place">{p.place}.</span>
        <span class="name">{p.name}</span>
        <span class="parts small muted">
          {#if r.title}Titel {r.title} · {/if}{#if r.artist}Interpret {r.artist} · {/if}{#if r.words}Wörter {r.words} · {/if}Jahr {r.year}
        </span>
        <span class="plus">+{r.total}</span>
        <span class="score">{p.score}</span>
      </div>
    {/each}
  </div>
  <div class="row" style="justify-content:center; margin-top:24px">
    <button class="btn primary big" onclick={next}>{lastRound ? '🏆 Zur Siegerehrung' : 'Nächster Song ▶'}</button>
  </div>
</section>

<style>
  .list {
    display: grid;
    gap: 10px;
    max-width: 820px;
    margin: 0 auto;
  }
  .item {
    display: grid;
    grid-template-columns: 2.5ch 1fr auto 4ch 4ch;
    gap: 14px;
    align-items: center;
    padding: 14px 18px;
    border-radius: 18px;
    border: 2px solid color-mix(in srgb, var(--c) 50%, transparent);
    background: color-mix(in srgb, var(--c) 8%, transparent);
    font-size: 1.25rem;
    animation: slide 0.45s ease both;
  }
  .place {
    font-family: var(--display);
    color: var(--muted);
  }
  .name {
    font-weight: 800;
    color: var(--c);
  }
  .plus {
    font-family: var(--display);
    color: var(--lime);
    text-align: right;
  }
  .score {
    font-family: var(--display);
    font-size: 1.6rem;
    text-align: right;
  }
  @media (max-width: 700px) {
    .parts {
      display: none;
    }
    .item {
      grid-template-columns: 2.5ch 1fr 4ch 4ch;
    }
  }
  @keyframes slide {
    from {
      opacity: 0;
      transform: translateX(-30px);
    }
  }
</style>
