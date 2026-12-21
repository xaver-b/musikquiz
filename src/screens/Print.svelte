<script>
  import { store } from '../lib/game/state.svelte.js';
  import { createCard, BINGO_LEVELS, levelCategories, categoryById } from '../lib/game/bingo.js';
  import { go } from '../lib/ui.svelte.js';

  // Karten des laufenden Bingo-Spiels – oder neue, leere Karten zum Ausdrucken
  const g = store.game;
  const fromGame = g?.setup.mode === 'bingo';
  let extra = $state(4);
  let pickLevel = $state('leicht');
  const level = $derived(fromGame ? g.setup.bingoLevel || 'leicht' : pickLevel);
  const fresh = $derived(Array.from({ length: extra }, (_, i) => ({ name: `Karte ${i + 1}`, color: '#333', card: createCard(pickLevel) })));
  const cards = $derived(fromGame ? g.players : fresh);
</script>

<div class="screen no-print">
  <div class="row">
    <button class="btn small" onclick={() => go(fromGame ? 'game' : 'home')}>← Zurück</button>
    <span class="spacer"></span>
    <button class="btn primary" onclick={() => window.print()}>🖨 Drucken / als PDF sichern</button>
  </div>
  <p class="muted small" style="margin-top:12px">
    {#if fromGame}
      Das sind die Karten aus dem laufenden Spiel. Kreuze auf Papier oder auf dem iPad – beides geht.
    {:else}
      Kein Bingo-Spiel aktiv: Hier sind zufällige Karten.
      Anzahl: <button class="btn small" onclick={() => (extra = Math.max(1, extra - 1))}>−</button> {extra}
      <button class="btn small" onclick={() => (extra = Math.min(12, extra + 1))}>+</button>
      · Seite:
      {#each Object.entries(BINGO_LEVELS) as [id, lv]}
        <button class={['btn', 'small', { primary: pickLevel === id }]} onclick={() => (pickLevel = id)}>{lv.label}</button>
      {/each}
    {/if}
    Auf dem iPad: Drucken → mit zwei Fingern auf die Vorschau aufziehen → Teilen → „In Dateien sichern“ ergibt ein PDF.
  </p>
</div>

<div class="sheets">
  {#each cards as p}
    <div class="sheet">
      <div class="head">
        <span class="brand">MUSIK · Bingo · {BINGO_LEVELS[level].label}</span>
        <span class="pname" style="border-color:{p.color}">{p.name}</span>
      </div>
      <div class="board">
        {#each p.card as f}
          {const c = $derived(categoryById[f.cat])}
          <div class="cell" style="--c:{c.color}">
            <span><em>{c.icon}</em>{c.short}</span>
            {#if f.marked}<b>✕</b>{/if}
          </div>
        {/each}
      </div>
      <div class="legend">
        {#each levelCategories(level) as c}
          <span><i style="background:{c.color}"></i>{c.label}</span>
        {/each}
      </div>
      <p class="rule">
        Kugel drehen, Song hören, Karte umdrehen: Wer die gedrehte Kategorie richtig hatte, kreuzt ein Feld
        dieser Farbe an. Reihe, Spalte oder Diagonale voll = BINGO!
      </p>
    </div>
  {/each}
</div>

<style>
  .sheets {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 24px;
    padding: 0 22px 40px;
    max-width: 1100px;
    margin: 0 auto;
  }
  .sheet {
    background: #fff;
    color: #111;
    border-radius: 14px;
    padding: 18px;
    font-family: var(--body);
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  .brand {
    font-family: var(--display);
    font-size: 0.9rem;
  }
  .pname {
    font-weight: 800;
    font-size: 1.2rem;
    border-bottom: 4px solid;
    min-width: 8ch;
    text-align: right;
  }
  .board {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 6px;
  }
  .cell {
    aspect-ratio: 1;
    border: 3px solid var(--c);
    background: color-mix(in srgb, var(--c) 30%, #fff);
    border-radius: 10px;
    display: grid;
    place-items: center;
    position: relative;
    text-align: center;
    font-weight: 700;
    font-size: 0.68rem;
    line-height: 1.1;
    padding: 3px;
    min-width: 0;
    overflow: hidden;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .cell em {
    display: block;
    font-style: normal;
    font-family: var(--display);
    font-size: 1.1rem;
  }
  .cell b {
    position: absolute;
    font-size: 2.6rem;
    color: #111;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    margin-top: 12px;
    font-size: 0.75rem;
  }
  .legend i {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    margin-right: 4px;
    vertical-align: -1px;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .rule {
    font-size: 0.72rem;
    color: #444;
    margin: 8px 0 0;
  }
  @media print {
    :global(body) {
      background: #fff !important;
    }
    :global(.toast) {
      display: none !important;
    }
    .no-print {
      display: none;
    }
    .sheets {
      display: block;
      padding: 0;
    }
    .sheet {
      break-inside: avoid;
      page-break-inside: avoid;
      width: 160mm;
      margin: 0 auto 14mm;
      border: 1px solid #ccc;
    }
    .sheet:nth-child(2n) {
      break-after: page;
    }
    .cell {
      font-size: 9pt;
    }
  }
</style>
