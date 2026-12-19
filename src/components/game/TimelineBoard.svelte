<script>
  import { sortTimeline } from '../../lib/game/timeline.js';
  import { songById } from '../../lib/library.js';

  // Zeitleiste eines Spielers. Im Auswahlmodus sind die Lücken antippbar.
  let { player, selectable = false, selected = null, onselect, highlight = null, showTitles = false } = $props();
  const cards = $derived(sortTimeline(player.timeline));
</script>

<div class="tl" style="--c:{player.color}">
  <div class="head">
    <strong style="color:{player.color}">{player.name}</strong>
    <span class="muted small">{cards.length} {cards.length === 1 ? 'Karte' : 'Karten'}</span>
  </div>
  <div class="track">
    {#each cards as c, i (c.songId)}
      {#if selectable}
        <button class={['slot', { on: selected === i }]} onclick={() => onselect?.(i)} aria-label="Vor {c.year} einordnen">
          {selected === i ? '▼' : '+'}
        </button>
      {/if}
      <div class={['card', { new: highlight === c.songId }]}>
        <span class="y">{c.year}</span>
        {#if showTitles}
          {const s = $derived(songById(c.songId))}
          {#if s}<span class="t">{s.title}</span>{/if}
        {/if}
      </div>
    {/each}
    {#if selectable}
      <button
        class={['slot', { on: selected === cards.length }]}
        onclick={() => onselect?.(cards.length)}
        aria-label="Ans Ende einordnen"
      >
        {selected === cards.length ? '▼' : '+'}
      </button>
    {/if}
  </div>
</div>

<style>
  .tl {
    border: 2px solid color-mix(in srgb, var(--c) 50%, transparent);
    border-radius: var(--radius);
    padding: 14px;
    background: color-mix(in srgb, var(--c) 6%, transparent);
  }
  .head {
    display: flex;
    justify-content: space-between;
    margin-bottom: 10px;
    font-size: 1.2rem;
  }
  .track {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding: 6px 2px 10px;
    align-items: stretch;
    -webkit-overflow-scrolling: touch;
  }
  .card {
    flex: none;
    min-width: 92px;
    max-width: 140px;
    padding: 12px 10px;
    border-radius: 14px;
    background: #1d1132;
    border: 2px solid var(--c);
    text-align: center;
    display: grid;
    gap: 4px;
    align-content: center;
  }
  .card.new {
    animation: drop 0.6s cubic-bezier(0.2, 1.4, 0.4, 1);
    box-shadow: 0 0 24px var(--c);
  }
  .y {
    font-family: var(--display);
    font-size: 1.5rem;
    color: var(--yellow);
  }
  .t {
    font-size: 0.75rem;
    color: var(--muted);
    line-height: 1.1;
  }
  .slot {
    flex: none;
    width: 56px;
    border-radius: 14px;
    border: 2px dashed var(--line);
    background: transparent;
    font-size: 1.5rem;
    color: var(--muted);
    min-height: 76px;
  }
  .slot.on {
    border-style: solid;
    border-color: var(--c);
    background: color-mix(in srgb, var(--c) 25%, transparent);
    color: #fff;
    box-shadow: 0 0 18px var(--c);
  }
  @keyframes drop {
    from {
      transform: translateY(-30px) scale(1.2);
      opacity: 0;
    }
  }
</style>
