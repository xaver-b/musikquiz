<script>
  import { categoryById, findBingo } from '../lib/game/bingo.js';

  // credits: erlaubte Kreuze dieser Runde je Kategorie (null = nur anzeigen)
  let { card, credits = null, ontap, size = 'normal' } = $props();
  const line = $derived(new Set(findBingo(card) || []));
</script>

<div class="board {size}">
  {#each card as field, i}
    {const cat = $derived(categoryById[field.cat])}
    {const can = $derived(credits && !field.marked && credits[field.cat] > 0)}
    <button
      type="button"
      class={['cell', { marked: field.marked, can: can, dim: credits && !can && !field.marked, win: line.has(i) }]}
      style="--c:{cat.color}"
      disabled={!ontap}
      onclick={() => ontap?.(i)}
      aria-label="{cat.label}{field.marked ? ', angekreuzt' : ''}"
    >
      <span class="ico">{cat.icon}</span>
      <span class="lbl">{cat.short}</span>
      {#if field.marked}<span class="x">✕</span>{/if}
    </button>
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 8px;
    width: min(560px, 100%);
    margin: 0 auto;
  }
  .board.small {
    gap: 5px;
    width: 100%;
  }
  .cell {
    aspect-ratio: 1;
    border-radius: 16px;
    border: 3px solid var(--c);
    background: color-mix(in srgb, var(--c) 14%, transparent);
    position: relative;
    display: grid;
    place-items: center;
    padding: 4px;
    transition:
      transform 0.15s ease,
      box-shadow 0.2s ease,
      opacity 0.2s;
  }
  .cell:disabled {
    cursor: default;
  }
  .small .cell {
    border-radius: 8px;
    border-width: 2px;
  }
  .lbl {
    font-weight: 700;
    font-size: clamp(0.55rem, 1.6vw, 0.85rem);
    color: var(--c);
    text-align: center;
    line-height: 1.1;
    hyphens: manual;
  }
  .cell {
    align-content: center;
    gap: 2px;
    min-width: 0;
    overflow: hidden;
  }
  .ico {
    font-family: var(--display);
    font-size: clamp(0.9rem, 3vw, 1.5rem);
    color: var(--c);
    line-height: 1;
  }
  .small .ico {
    font-size: 0.8rem;
  }
  .cell.marked .ico {
    color: #120822;
    opacity: 0.5;
  }
  .small .lbl {
    display: none;
  }
  .cell.can {
    box-shadow:
      0 0 18px var(--c),
      inset 0 0 18px color-mix(in srgb, var(--c) 40%, transparent);
    animation: glow 1.2s ease-in-out infinite alternate;
  }
  .cell.dim {
    opacity: 0.35;
  }
  .cell.marked {
    background: var(--c);
  }
  .cell.marked .lbl {
    color: #120822;
    opacity: 0.55;
  }
  .x {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: clamp(2rem, 7vw, 3.4rem);
    font-weight: 900;
    color: #120822;
    animation: stamp 0.35s cubic-bezier(0.2, 1.6, 0.4, 1) both;
  }
  .small .x {
    font-size: 1.1rem;
  }
  .cell.win {
    outline: 4px solid #fff;
    outline-offset: 2px;
    box-shadow: 0 0 30px #fff;
  }
  @keyframes glow {
    from {
      transform: scale(1);
    }
    to {
      transform: scale(1.04);
    }
  }
  @keyframes stamp {
    from {
      transform: scale(2.2) rotate(-20deg);
      opacity: 0;
    }
    to {
      transform: scale(1) rotate(0);
      opacity: 1;
    }
  }
</style>
