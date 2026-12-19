<script>
  import { parseYear } from '../../lib/game/scoring.js';
  import { categoryById } from '../../lib/game/bingo.js';

  // variant: 'points' (Stopp/Schnell) oder 'bingo'
  let { player, answer, song, variant = 'points', preview } = $props();

  const hasWords = $derived(!!song.firstWords);
  const toggles = $derived(
    variant === 'bingo'
      ? [
          ['title', 'Titel'],
          ['artist', 'Interpret'],
          ...(hasWords ? [['words', '5 Wörter']] : []),
          ['genre', 'Genre'],
        ]
      : [
          ['title', 'Titel'],
          ['artist', 'Interpret'],
          ...(hasWords ? [['words', '5 Wörter']] : []),
        ],
  );

  const parsed = $derived(parseYear(answer.yearGuess));
  const invalidYear = $derived(answer.yearGuess !== '' && parsed === null);

  function bump(d) {
    const base = parsed ?? song.year - (song.year % 10) + 5;
    answer.yearGuess = String(Math.min(2030, Math.max(1950, base + d)));
  }
</script>

<div class="arow" style="--c:{player.color}">
  <div class="who">
    <span class="dot"></span>
    <span class="name">{player.name}</span>
  </div>

  <div class="toggles">
    {#each toggles as [key, label]}
      <button
        type="button"
        class={['tog', { on: answer[key] }]}
        style="--tc:{variant === 'bingo' ? categoryById[key].color : 'var(--lime)'}"
        aria-pressed={answer[key]}
        onclick={() => (answer[key] = !answer[key])}
      >
        <span class="tick">{answer[key] ? '✓' : ''}</span>{label}
      </button>
    {/each}
  </div>

  <div class="year">
    <button type="button" class="icon-btn" onclick={() => bump(-1)} aria-label="Jahr minus eins">−</button>
    <input
      type="text"
      inputmode="numeric"
      pattern="[0-9]*"
      maxlength="4"
      placeholder="Jahr"
      aria-label="Geschätztes Jahr von {player.name}"
      class={{ bad: invalidYear }}
      bind:value={answer.yearGuess}
    />
    <button type="button" class="icon-btn" onclick={() => bump(1)} aria-label="Jahr plus eins">+</button>
  </div>

  <div class="result">
    {#if variant === 'bingo'}
      <div class="cats">
        {#each preview as c}
          <span class="cat" style="--cc:{categoryById[c].color}">{categoryById[c].label}</span>
        {:else}
          <span class="muted small">noch nichts</span>
        {/each}
      </div>
    {:else}
      <div class="pts">
        <span class="total">{preview.total}</span>
        <span class="small muted">Jahr: {preview.year}</span>
      </div>
    {/if}
  </div>
</div>

<style>
  .arow {
    display: grid;
    grid-template-columns: minmax(110px, 1fr) auto auto minmax(110px, auto);
    gap: 14px;
    align-items: center;
    padding: 14px 16px;
    border-radius: var(--radius);
    border: 2px solid color-mix(in srgb, var(--c) 55%, transparent);
    background: color-mix(in srgb, var(--c) 7%, rgba(0, 0, 0, 0.25));
  }
  @media (max-width: 1000px) {
    .arow {
      grid-template-columns: 1fr auto;
    }
    .toggles {
      grid-column: 1 / -1;
      order: 3;
    }
    .year {
      order: 4;
    }
    .result {
      order: 2;
    }
  }
  .who {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .dot {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--c);
    box-shadow: 0 0 12px var(--c);
    flex: none;
  }
  .name {
    font-weight: 800;
    font-size: 1.3rem;
    color: var(--c);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .toggles {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .tog {
    min-height: 58px;
    padding: 8px 16px;
    border-radius: 16px;
    border: 2px solid var(--line);
    background: rgba(255, 255, 255, 0.04);
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: all 0.15s ease;
  }
  .tick {
    width: 26px;
    height: 26px;
    border-radius: 8px;
    border: 2px solid var(--line);
    display: grid;
    place-items: center;
    font-size: 1rem;
  }
  .tog.on {
    border-color: var(--tc);
    background: color-mix(in srgb, var(--tc) 20%, transparent);
    box-shadow: 0 0 14px color-mix(in srgb, var(--tc) 60%, transparent);
  }
  .tog.on .tick {
    background: var(--tc);
    border-color: var(--tc);
    color: #0a0612;
  }
  .year {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .year input {
    width: 5.2ch;
    text-align: center;
    font-family: var(--display);
    font-size: 1.4rem;
    padding: 8px 6px;
  }
  .year input.bad {
    border-color: var(--red);
  }
  .year .icon-btn {
    width: 48px;
    height: 48px;
  }
  .result {
    text-align: right;
  }
  .pts {
    display: grid;
    justify-items: end;
  }
  .total {
    font-family: var(--display);
    font-size: 2.2rem;
    color: var(--yellow);
    line-height: 1;
  }
  .cats {
    display: flex;
    gap: 5px;
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  .cat {
    padding: 3px 9px;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 700;
    background: var(--cc);
    color: #0a0612;
  }
</style>
