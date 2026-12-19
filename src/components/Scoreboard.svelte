<script>
  import { store, standings } from '../lib/game/state.svelte.js';
  import { unitLabel } from '../lib/game/scoring.js';
  let { onclose } = $props();
  const g = $derived(store.game);
  const list = $derived(g ? standings() : []);
  const max = $derived(Math.max(1, ...list.map((p) => p.score)));
</script>

<div class="overlay" role="dialog" aria-modal="true" aria-label="Punktestand">
  <div class="panel sheet">
    <div class="row">
      <h2>Punktestand</h2>
      <span class="spacer"></span>
      <button class="icon-btn" onclick={onclose} aria-label="Schließen">✕</button>
    </div>
    {#if g}
      <p class="muted">Runde {g.round}{g.setup.end.type === 'rounds' && ['stopp', 'schnell'].includes(g.setup.mode) ? ` von ${g.setup.end.rounds}` : ''}</p>
      <ul>
        {#each list as p (p.id)}
          <li style="--c:{p.color}">
            <span class="place">{p.place}.</span>
            <span class="name">{p.name}</span>
            <span class="bar"><span style="width:{(p.score / max) * 100}%"></span></span>
            <span class="score">{p.score} <small>{unitLabel(g.setup.mode, p.score)}</small></span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(5, 2, 10, 0.75);
    backdrop-filter: blur(6px);
    z-index: 50;
    display: grid;
    place-items: center;
    padding: 20px;
    animation: fade 0.2s ease;
  }
  .sheet {
    width: min(720px, 100%);
    max-height: 90dvh;
    overflow: auto;
    background: #160c28;
  }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 12px;
  }
  li {
    display: grid;
    grid-template-columns: 2.2ch minmax(5ch, 1fr) 2fr auto;
    align-items: center;
    gap: 12px;
    font-size: 1.3rem;
  }
  .place {
    font-family: var(--display);
    color: var(--muted);
  }
  .name {
    font-weight: 800;
    color: var(--c);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .bar {
    height: 18px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--c);
    box-shadow: 0 0 14px var(--c);
    border-radius: 999px;
    transition: width 0.6s ease;
  }
  .score {
    font-family: var(--display);
    text-align: right;
  }
  small {
    font-family: var(--body);
    font-size: 0.7rem;
    color: var(--muted);
  }
  @keyframes fade {
    from {
      opacity: 0;
    }
  }
</style>
