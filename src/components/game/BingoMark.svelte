<script>
  import BingoCard from '../BingoCard.svelte';
  import { store, toggleMark, finishMarking, canStillMark } from '../../lib/game/state.svelte.js';
  import { categoryById, findBingo } from '../../lib/game/bingo.js';
  import { pauseSong, resetPlayback } from '../../lib/playback.svelte.js';

  const g = $derived(store.game);
  let active = $state(store.game.players[0].id);
  const player = $derived(g.players.find((p) => p.id === active));
  const credits = $derived(g.current.credits[active] || {});
  const open = $derived(Object.entries(credits).filter(([, n]) => n > 0));
  const markedNow = $derived(Object.keys(g.current.marked || {}).some((k) => k.startsWith(active + ':')));

  function tap(i) {
    toggleMark(active, i);
  }

  function nextPlayer() {
    const idx = g.players.findIndex((p) => p.id === active);
    active = g.players[(idx + 1) % g.players.length].id;
  }

  function done() {
    pauseSong();
    resetPlayback();
    finishMarking();
  }

  // Wer hat noch offene Kreuze, die auch setzbar sind?
  const pending = $derived(g.players.filter((p) => canStillMark(p.id)));
</script>

<section class="mark">
  <h2 class="center">Ankreuzen</h2>
  <div class="tabs">
    {#each g.players as p (p.id)}
      <button class={['tab', { on: p.id === active }]} style="--c:{p.color}" onclick={() => (active = p.id)}>
        {p.name}
        {#if canStillMark(p.id)}<span class="dot"></span>{/if}
        {#if findBingo(p.card)}<span>🎉</span>{/if}
      </button>
    {/each}
  </div>

  <div class="body">
    <div class="side">
      <h3 style="color:{player.color}">{player.name}</h3>
      {#if open.length}
        <p>Darf ankreuzen:</p>
        <div class="creds">
          {#each open as [cat, n]}
            <span class="cred" style="--cc:{categoryById[cat].color}">{n}× {categoryById[cat].label}</span>
          {/each}
        </div>
        {#if !canStillMark(active)}
          <p class="muted small">Alle Felder dieser Farbe sind schon angekreuzt.</p>
        {:else}
          <p class="muted small">Tippe auf ein leuchtendes Feld. Nochmal tippen nimmt das Kreuz zurück.</p>
        {/if}
      {:else if markedNow}
        <p class="done">✓ Kreuz gesetzt</p>
        <p class="muted small">Zum Zurücknehmen das Kreuz nochmal antippen.</p>
      {:else}
        <p class="muted">Diesmal kein Kreuz.</p>
      {/if}
      {#if findBingo(player.card)}
        <p class="bingo">BINGO!</p>
      {/if}
      <button class="btn small" onclick={nextPlayer}>Nächste Karte ▶</button>
    </div>
    <BingoCard card={player.card} credits={credits} ontap={tap} />
  </div>

  <div class="row" style="justify-content:center; margin-top:20px">
    <button class="btn primary big" onclick={done}>
      {pending.length ? `Fertig (${pending.length} noch offen)` : 'Fertig – nächster Song'}
    </button>
  </div>
</section>

<style>
  .tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
    margin-bottom: 18px;
  }
  .tab {
    min-height: 54px;
    padding: 8px 18px;
    border-radius: 999px;
    border: 2px solid color-mix(in srgb, var(--c) 50%, transparent);
    background: transparent;
    font-weight: 800;
    color: var(--c);
    display: inline-flex;
    gap: 6px;
    align-items: center;
  }
  .tab.on {
    background: var(--c);
    color: #0a0612;
    box-shadow: 0 0 20px var(--c);
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: currentColor;
    animation: blink 1s infinite alternate;
  }
  .body {
    display: grid;
    grid-template-columns: minmax(220px, 1fr) 2fr;
    gap: 24px;
    align-items: start;
  }
  @media (max-width: 800px) {
    .body {
      grid-template-columns: 1fr;
    }
  }
  .creds {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 12px;
  }
  .cred {
    background: var(--cc);
    color: #0a0612;
    font-weight: 800;
    padding: 6px 12px;
    border-radius: 999px;
  }
  .done {
    font-weight: 800;
    color: var(--lime);
    font-size: 1.2rem;
  }
  .bingo {
    font-family: var(--display);
    font-size: 2.4rem;
    color: var(--yellow);
    text-shadow: 0 0 20px var(--yellow);
  }
  @keyframes blink {
    to {
      opacity: 0.2;
    }
  }
</style>
