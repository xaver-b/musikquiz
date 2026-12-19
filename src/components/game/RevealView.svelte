<script>
  import FlipCard from '../FlipCard.svelte';
  import AnswerRow from './AnswerRow.svelte';
  import { store, currentSong, commitScores, commitBingo, save } from '../../lib/game/state.svelte.js';
  import { scoreAnswer } from '../../lib/game/scoring.js';
  import { correctCategories } from '../../lib/game/bingo.js';
  import { playback, pauseSong, resumeSong } from '../../lib/playback.svelte.js';
  import { YEAR_TABLE } from '../../lib/game/scoring.js';

  const g = $derived(store.game);
  const song = $derived(currentSong());
  const bingo = $derived(g.setup.mode === 'bingo');
  let flipped = $state(false);

  // Antworten bei jeder Änderung sichern
  $effect(() => {
    JSON.stringify(g.current.answers);
    save();
  });

  function submit() {
    if (bingo) commitBingo();
    else commitScores();
  }

  function toggleMusic() {
    if (playback.status === 'playing') pauseSong();
    else resumeSong();
  }
</script>

<section class="reveal">
  <div class="cardwrap">
    <FlipCard {song} {flipped} />
    <div class="row center-row">
      {#if !flipped}
        <button class="btn primary big" onclick={() => (flipped = true)}>Aufdecken</button>
      {:else}
        <button class="btn small" onclick={toggleMusic}>
          {playback.status === 'playing' ? '⏸ Musik pausieren' : '▶ Weiterhören'}
        </button>
      {/if}
    </div>
  </div>

  {#if flipped}
    <div class="answers">
      <h3>Wer hatte was richtig?</h3>
      <p class="muted small">
        {#if bingo}
          Tippe an, was stimmt, und gib das geschätzte Jahr ein. „Jahr ±2“ und „Jahrzehnt“ rechnet die App aus.
        {:else}
          Tippe an, was stimmt, und gib das geschätzte Jahr ein – die App rechnet die Punkte aus.
        {/if}
      </p>
      <div class="grid">
        {#each g.players as p (p.id)}
          <AnswerRow
            player={p}
            answer={g.current.answers[p.id]}
            {song}
            variant={bingo ? 'bingo' : 'points'}
            preview={bingo
              ? correctCategories(g.current.answers[p.id], song)
              : scoreAnswer(g.current.answers[p.id], song, g.setup.points)}
          />
        {/each}
      </div>
      {#if !bingo}
        <details class="legend small muted">
          <summary>Punkte fürs Jahr</summary>
          {#each YEAR_TABLE as r}<span>{r.label}: <b>{r.points}</b></span>{/each}
          <span>sonst: <b>0</b></span>
        </details>
      {/if}
      <div class="row center-row">
        <button class="btn cyan big" onclick={submit}>
          {bingo ? 'Weiter zum Ankreuzen' : 'Punkte verbuchen'}
        </button>
      </div>
    </div>
  {/if}
</section>

<style>
  .reveal {
    display: grid;
    gap: 26px;
  }
  .cardwrap {
    display: grid;
    gap: 18px;
  }
  .center-row {
    justify-content: center;
  }
  .answers {
    animation: rise 0.5s ease 0.5s both;
  }
  .legend {
    margin: 14px 0;
  }
  .legend span {
    display: inline-block;
    margin-right: 14px;
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
  }
</style>
