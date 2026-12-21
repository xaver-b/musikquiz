<script>
  import { store, standings, newGame, quitGame } from '../lib/game/state.svelte.js';
  import { unitLabel } from '../lib/game/scoring.js';
  import { go } from '../lib/ui.svelte.js';
  import { findBingo } from '../lib/game/bingo.js';
  import BingoCard from '../components/BingoCard.svelte';

  const g = $derived(store.game);
  const list = $derived(standings());
  const winners = $derived(g.players.filter((p) => g.winners.includes(p.id)));
  const top3 = $derived([list[1], list[0], list[2]]); // Treppchen: 2 – 1 – 3
  const reasonText = {
    rounds: 'Alle Runden gespielt',
    target: 'Zielpunktzahl erreicht',
    deck: 'Keine Songs mehr übrig',
    bingo: 'BINGO!',
    timeline: 'Zeitleiste voll!',
    abbruch: 'Spiel beendet',
  };

  const confetti = Array.from({ length: 70 }, (_, i) => ({
    left: (i * 37) % 100,
    delay: ((i * 13) % 30) / 10,
    dur: 3 + ((i * 7) % 20) / 10,
    color: ['#ff2bd6', '#22e6ff', '#b6ff3b', '#ffe14d', '#ff8a3d', '#a774ff'][i % 6],
    rot: (i * 47) % 360,
  }));

  function again() {
    const setup = $state.snapshot(g.setup);
    const players = g.players.map((p) => ({ name: p.name, color: p.color }));
    newGame(setup, players);
  }

  function home() {
    quitGame();
    go('home');
  }
</script>

<div class="confetti" aria-hidden="true">
  {#each confetti as c}
    <i style="left:{c.left}%; background:{c.color}; animation-delay:{c.delay}s; animation-duration:{c.dur}s; transform:rotate({c.rot}deg)"></i>
  {/each}
</div>

<div class="screen podium-screen">
  <p class="reason center">{reasonText[g.endReason] || ''}</p>
  {#if g.setup.mode === 'bingo' && g.setup.bingoCards === 'papier' && g.endReason !== 'bingo'}
    <p class="center muted">Niemand hat Bingo – gewertet wird, wer am öftesten richtig lag (= die meisten Kreuze).</p>
  {/if}
  <h1 class="center neon-pink">
    {#if winners.length > 1}Gleichstand!{:else}{winners[0]?.name} gewinnt!{/if}
  </h1>
  {#if winners.length > 1}
    <p class="center" style="font-size:1.4rem">{winners.map((w) => w.name).join(' & ')}</p>
  {/if}

  {#if g.players.length > 1}
    <div class="stairs">
      {#each top3 as p, i}
        {#if p}
          <div class="step s{p.place <= 3 ? p.place : 3}" style="--c:{p.color}; animation-delay:{[0.4, 0.9, 0][i]}s">
            <div class="who">
              {#if p.place === 1}<div class="crown">👑</div>{/if}
              <div class="name">{p.name}</div>
              <div class="pts">{p.score} {unitLabel(g.setup.mode, p.score)}</div>
            </div>
            <div class="block"><span>{p.place}</span></div>
          </div>
        {:else}
          <div></div>
        {/if}
      {/each}
    </div>
  {/if}

  {#if g.setup.mode === 'bingo'}
    {const w = $derived(g.players.find((p) => p.card && findBingo(p.card)))}
    {#if w}
      <div class="wincard">
        <BingoCard card={w.card} />
      </div>
    {/if}
  {/if}

  <div class="panel full">
    {#each list as p (p.id)}
      <div class="line" style="--c:{p.color}">
        <span class="pl">{p.place}.</span>
        <span class="nm">{p.name}</span>
        <span class="sc">{p.score} <small>{unitLabel(g.setup.mode, p.score)}</small></span>
      </div>
    {/each}
  </div>

  <div class="row" style="justify-content:center; margin-top:24px">
    <button class="btn primary big" onclick={again}>Nochmal spielen</button>
    <button class="btn big" onclick={home}>Zur Startseite</button>
  </div>
</div>

<style>
  .podium-screen {
    position: relative;
    z-index: 1;
  }
  .reason {
    font-family: var(--display);
    color: var(--cyan);
    letter-spacing: 0.1em;
    margin-top: 10px;
  }
  .stairs {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    align-items: end;
    gap: 12px;
    max-width: 760px;
    margin: 30px auto 24px;
  }
  .step {
    display: grid;
    gap: 10px;
    text-align: center;
    animation: up 0.8s cubic-bezier(0.2, 1.3, 0.4, 1) both;
  }
  .who {
    display: grid;
    gap: 2px;
  }
  .crown {
    font-size: 3rem;
    animation: bob 1.5s ease-in-out infinite alternate;
  }
  .name {
    font-weight: 800;
    font-size: clamp(1.2rem, 3.5vw, 1.8rem);
    color: var(--c);
    overflow-wrap: anywhere;
  }
  .pts {
    color: var(--muted);
  }
  .block {
    border-radius: 18px 18px 6px 6px;
    background: linear-gradient(180deg, var(--c), color-mix(in srgb, var(--c) 30%, #0a0612));
    box-shadow: 0 0 40px color-mix(in srgb, var(--c) 60%, transparent);
    display: grid;
    place-items: center;
  }
  .block span {
    font-family: var(--display);
    font-size: clamp(2.4rem, 7vw, 4rem);
    color: #0a0612;
    opacity: 0.7;
  }
  .s1 .block {
    height: 220px;
  }
  .s2 .block {
    height: 160px;
  }
  .s3 .block {
    height: 110px;
  }
  .wincard {
    max-width: 480px;
    margin: 0 auto 24px;
  }
  .full {
    max-width: 640px;
    margin: 0 auto;
    display: grid;
    gap: 8px;
  }
  .line {
    display: grid;
    grid-template-columns: 3ch 1fr auto;
    font-size: 1.25rem;
    gap: 10px;
  }
  .pl {
    color: var(--muted);
    font-family: var(--display);
  }
  .nm {
    color: var(--c);
    font-weight: 800;
  }
  .sc {
    font-family: var(--display);
  }
  small {
    font-family: var(--body);
    color: var(--muted);
    font-size: 0.7rem;
  }
  .confetti {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 0;
  }
  .confetti i {
    position: absolute;
    top: -20px;
    width: 10px;
    height: 16px;
    border-radius: 2px;
    animation: fall linear infinite;
    opacity: 0.85;
  }
  @keyframes fall {
    to {
      transform: translateY(110vh) rotate(720deg);
    }
  }
  @keyframes up {
    from {
      transform: translateY(80px);
      opacity: 0;
    }
  }
  @keyframes bob {
    to {
      transform: translateY(-8px);
    }
  }
</style>
