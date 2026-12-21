<script>
  import FlipCard from '../FlipCard.svelte';
  import { store, currentSong, toggleCorrect, commitBingo } from '../../lib/game/state.svelte.js';
  import { categoryById } from '../../lib/game/bingo.js';
  import { playback, pauseSong, resumeSong } from '../../lib/playback.svelte.js';

  const g = $derived(store.game);
  const song = $derived(currentSong());
  const cat = $derived(categoryById[g.current.category]);
  const papier = $derived(g.setup.bingoCards === 'papier');
  let flipped = $state(false);

  function toggleMusic() {
    if (playback.status === 'playing') pauseSong();
    else resumeSong();
  }
</script>

<section class="reveal">
  {#if !flipped}
    <div class="ask center" style="--c:{cat.color}">
      <span class="muted">Gesucht war:</span>
      <span class="cat">{cat.label}</span>
      <span class="muted small">Habt ihr eure Antwort? Dann Karte umdrehen!</span>
    </div>
  {/if}

  <FlipCard {song} {flipped} category={cat.id} onflip={() => (flipped = true)} />

  <div class="row center-row">
    {#if !flipped}
      <button class="btn primary big" onclick={() => (flipped = true)}>Karte umdrehen</button>
    {:else}
      <button class="btn small" onclick={toggleMusic}>
        {playback.status === 'playing' ? '⏸ Musik pausieren' : '▶ Weiterhören'}
      </button>
    {/if}
  </div>

  {#if flipped}
    <div class="who">
      <h3>Wer hatte „{cat.label}“ richtig?</h3>
      <p class="muted small">
        {#if papier}
          Antippen, wer richtig lag – diese Spieler kreuzen auf ihrer Karte ein <b style="color:{cat.color}">farbiges</b> Feld an.
        {:else}
          Antippen, wer richtig lag – danach kreuzt jeder ein <b style="color:{cat.color}">farbiges</b> Feld auf seiner Karte an.
        {/if}
      </p>
      <div class="players">
        {#each g.players as p (p.id)}
          {const ok = $derived(!!g.current.answers[p.id].correct)}
          <button class={['pl', { ok }]} style="--p:{p.color}; --c:{cat.color}" onclick={() => toggleCorrect(p.id)} aria-pressed={ok}>
            <span class="name">{p.name}</span>
            <span class="mark">{ok ? '✓ richtig' : 'falsch'}</span>
          </button>
        {/each}
      </div>
      <div class="row center-row">
        <button class="btn cyan big" onclick={() => commitBingo()}>
          {papier ? 'Weiter – nächste Runde' : 'Weiter zum Ankreuzen'}
        </button>
      </div>
    </div>
  {/if}
</section>

<style>
  .reveal {
    display: grid;
    gap: 22px;
  }
  .ask {
    display: grid;
    gap: 4px;
  }
  .cat {
    font-family: var(--display);
    font-size: clamp(1.8rem, 6vw, 2.8rem);
    color: var(--c);
    text-shadow: 0 0 22px var(--c);
  }
  .center-row {
    justify-content: center;
  }
  .who {
    animation: rise 0.5s ease 0.4s both;
    display: grid;
    gap: 12px;
  }
  .players {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 12px;
  }
  .pl {
    min-height: 76px;
    border-radius: 18px;
    border: 3px solid color-mix(in srgb, var(--p) 60%, transparent);
    background: rgba(255, 255, 255, 0.04);
    display: grid;
    gap: 2px;
    place-items: center;
    padding: 10px;
    transition:
      background 0.2s,
      box-shadow 0.2s,
      transform 0.1s;
  }
  .pl:active {
    transform: scale(0.96);
  }
  .pl .name {
    font-weight: 800;
    font-size: 1.2rem;
    color: var(--p);
  }
  .pl .mark {
    font-size: 0.9rem;
    color: var(--muted);
  }
  .pl.ok {
    border-color: var(--c);
    background: color-mix(in srgb, var(--c) 25%, transparent);
    box-shadow: 0 0 22px color-mix(in srgb, var(--c) 60%, transparent);
  }
  .pl.ok .mark {
    color: #fff;
    font-weight: 800;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
  }
</style>
