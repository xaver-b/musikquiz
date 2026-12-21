<script>
  import { onMount } from 'svelte';
  import PlayingView from '../components/game/PlayingView.svelte';
  import RevealView from '../components/game/RevealView.svelte';
  import BingoReveal from '../components/game/BingoReveal.svelte';
  import SpinView from '../components/game/SpinView.svelte';
  import RoundResult from '../components/game/RoundResult.svelte';
  import BingoMark from '../components/game/BingoMark.svelte';
  import TimelineReveal from '../components/game/TimelineReveal.svelte';
  import TimelineBoard from '../components/game/TimelineBoard.svelte';
  import Countdown from '../components/Countdown.svelte';
  import Scoreboard from '../components/Scoreboard.svelte';
  import BingoCard from '../components/BingoCard.svelte';
  import Podium from './Podium.svelte';
  import { store, MODES, setPhase, finish, quitGame, declareBingo } from '../lib/game/state.svelte.js';
  import { pauseSong, resetPlayback } from '../lib/playback.svelte.js';
  import { ui, go, keepAwake } from '../lib/ui.svelte.js';

  const g = $derived(store.game);
  const phase = $derived(g?.current?.phase);
  const mode = $derived(g?.setup.mode);
  const papier = $derived(mode === 'bingo' && g?.setup.bingoCards === 'papier');
  let bingoPick = $state([]);

  function callBingo() {
    if (!bingoPick.length) return;
    pauseSong();
    resetPlayback();
    declareBingo([...bingoPick]);
    bingoPick = [];
    ui.overlay = null;
  }

  onMount(() => {
    keepAwake(true);
    return () => keepAwake(false);
  });

  function endNow() {
    pauseSong();
    resetPlayback();
    finish('abbruch');
    ui.overlay = null;
  }

  function leave() {
    pauseSong();
    resetPlayback();
    go('home');
  }

  function discard() {
    if (!confirm('Spiel wirklich verwerfen? Der Punktestand geht verloren.')) return;
    pauseSong();
    resetPlayback();
    quitGame();
    go('home');
  }
</script>

{#if !g}
  <div class="screen center">
    <p>Kein Spiel aktiv.</p>
    <button class="btn primary" onclick={() => go('home')}>Zur Startseite</button>
  </div>
{:else if g.finished}
  <Podium />
{:else}
  <div class="screen">
    <header class="top row">
      <button class="icon-btn" onclick={() => (ui.overlay = 'menu')} aria-label="Menü">☰</button>
      <div class="info">
        <span class="mode">{MODES[mode].icon} {MODES[mode].label}</span>
        <span class="muted">
          {mode === 'bingo' ? 'Runde' : 'Song'} {g.round}{['stopp', 'schnell'].includes(mode) && g.setup.end.type === 'rounds' ? ` / ${g.setup.end.rounds}` : mode === 'bingo' ? ` / ${g.setup.bingoRounds}` : ''}
        </span>
      </div>
      <span class="spacer"></span>
      {#if papier}
        <button class="btn small bingo-call" onclick={() => (ui.overlay = 'bingo')}>BINGO!</button>
      {:else if mode === 'bingo'}
        <button class="btn small" onclick={() => (ui.overlay = 'cards')}>🎯 Karten</button>
      {:else if mode === 'zeitleiste'}
        <button class="btn small" onclick={() => (ui.overlay = 'cards')}>📅 Zeitleisten</button>
      {/if}
      <button class="btn small" onclick={() => (ui.overlay = 'scores')}>🏆 Punkte</button>
    </header>

    <main>
      {#key g.current.songId}
        {#if phase === 'spin'}
          <SpinView />
        {:else if phase === 'playing'}
          <PlayingView />
        {:else if phase === 'countdown'}
          <Countdown seconds={g.setup.countdown} label="Stifte weg in …" ondone={() => setPhase('reveal')} />
        {:else if phase === 'reveal' && mode === 'zeitleiste'}
          <TimelineReveal />
        {:else if phase === 'reveal' && mode === 'bingo'}
          <BingoReveal />
        {:else if phase === 'reveal'}
          <RevealView />
        {:else if phase === 'scored'}
          <RoundResult />
        {:else if phase === 'mark'}
          <BingoMark />
        {/if}
      {/key}
    </main>
  </div>

  {#if ui.overlay === 'scores'}
    <Scoreboard onclose={() => (ui.overlay = null)} />
  {:else if ui.overlay === 'cards'}
    <div class="overlay" role="dialog" aria-modal="true">
      <div class="panel sheet">
        <div class="row">
          <h2>{mode === 'bingo' ? 'Bingo-Karten' : 'Zeitleisten'}</h2>
          <span class="spacer"></span>
          <button class="icon-btn" onclick={() => (ui.overlay = null)} aria-label="Schließen">✕</button>
        </div>
        {#if mode === 'bingo'}
          <div class="cards">
            {#each g.players as p (p.id)}
              <div>
                <h3 style="color:{p.color}">{p.name}</h3>
                <BingoCard card={p.card} size="small" />
              </div>
            {/each}
          </div>
        {:else}
          <div class="grid">
            {#each g.players as p (p.id)}
              <TimelineBoard player={p} showTitles />
            {/each}
          </div>
        {/if}
      </div>
    </div>
  {:else if ui.overlay === 'bingo'}
    <div class="overlay" role="dialog" aria-modal="true">
      <div class="panel sheet menu">
        <h2>Wer hat BINGO?</h2>
        <p class="muted small">Eine volle Reihe, Spalte oder Diagonale? Kurz gemeinsam prüfen, dann antippen.</p>
        {#each g.players as p (p.id)}
          {const on = $derived(bingoPick.includes(p.id))}
          <button
            class={['btn', 'block', { pick: on }]}
            style="--c:{p.color}"
            onclick={() => (bingoPick = on ? bingoPick.filter((x) => x !== p.id) : [...bingoPick, p.id])}
          >
            {on ? '🎉 ' : ''}{p.name}
          </button>
        {/each}
        <button class="btn primary block" disabled={!bingoPick.length} onclick={callBingo}>Gewonnen – Siegerehrung</button>
        <button class="btn block ghost" onclick={() => ((bingoPick = []), (ui.overlay = null))}>Abbrechen</button>
      </div>
    </div>
  {:else if ui.overlay === 'menu'}
    <div class="overlay" role="dialog" aria-modal="true">
      <div class="panel sheet menu">
        <h2>Menü</h2>
        <button class="btn block" onclick={() => (ui.overlay = null)}>Zurück zum Spiel</button>
        <button class="btn block" onclick={endNow}>🏆 Spiel beenden &amp; Siegerehrung</button>
        {#if papier}
          <button class="btn block" onclick={() => (ui.overlay = 'bingo')}>🎉 Jemand hat BINGO!</button>
        {/if}
        {#if mode === 'bingo'}
          <button class="btn block" onclick={() => go('print')}>🖨 Bingo-Karten drucken</button>
        {/if}
        <button class="btn block" onclick={leave}>Pause – zur Startseite</button>
        <button class="btn block ghost" onclick={discard}>Spiel verwerfen</button>
      </div>
    </div>
  {/if}
{/if}

<style>
  .top {
    margin-bottom: 18px;
    flex-wrap: nowrap;
  }
  .info {
    display: grid;
    line-height: 1.2;
  }
  .mode {
    font-family: var(--display);
    font-size: 1.1rem;
  }
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(5, 2, 10, 0.75);
    backdrop-filter: blur(6px);
    z-index: 50;
    display: grid;
    place-items: center;
    padding: 20px;
  }
  .sheet {
    width: min(900px, 100%);
    max-height: 90dvh;
    overflow: auto;
    background: #160c28;
  }
  .menu {
    width: min(460px, 100%);
    display: grid;
    gap: 12px;
  }
  .btn.pick {
    background: var(--c);
    color: #0a0612;
    box-shadow: 0 0 20px var(--c);
  }
  .bingo-call {
    background: var(--yellow);
    color: #0a0612;
    font-family: var(--display);
    box-shadow: 0 0 18px rgba(255, 225, 77, 0.7);
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px;
  }
  @media (max-width: 600px) {
    .top .btn.small {
      padding: 8px 12px;
    }
  }
</style>
