<script>
  import { store, spin, setPhase } from '../../lib/game/state.svelte.js';
  import { levelCategories, categoryById } from '../../lib/game/bingo.js';

  const g = $derived(store.game);
  const cats = $derived(levelCategories(g.setup.bingoLevel));
  const seg = $derived(360 / cats.length);

  // Wurde schon gedreht (z. B. nach Neuladen)? Dann direkt Ergebnis zeigen.
  let rotation = $state(0);
  let spinning = $state(false);
  let done = $state(!!store.game.current.category);

  if (store.game.current.category) {
    const i = levelCategories(store.game.setup.bingoLevel).findIndex((c) => c.id === store.game.current.category);
    rotation = -(i * (360 / 5) + 360 / 10);
  }

  const chosen = $derived(g.current.category ? categoryById[g.current.category] : null);

  function point(angle, r) {
    const a = (angle * Math.PI) / 180;
    return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
  }

  function slice(i) {
    const [x0, y0] = point(i * seg, 96);
    const [x1, y1] = point((i + 1) * seg, 96);
    return `M100,100 L${x0},${y0} A96,96 0 0,1 ${x1},${y1} Z`;
  }

  function doSpin() {
    if (spinning) return;
    const r = spin();
    const center = r.index * seg + seg / 2;
    const current = ((rotation % 360) + 360) % 360;
    const target = (360 - center) % 360;
    const delta = (target - current + 360) % 360;
    spinning = true;
    done = false;
    rotation += 360 * 5 + delta;
  }

  function landed() {
    spinning = false;
    done = true;
  }
</script>

<section class="spin">
  <div class="wheel-wrap">
    <div class="pointer" aria-hidden="true"></div>
    <svg
      viewBox="0 0 200 200"
      class="wheel"
      style="transform: rotate({rotation}deg)"
      ontransitionend={landed}
      role="img"
      aria-label="Kategorie-Rad"
    >
      <defs>
        <radialGradient id="ball" cx="40%" cy="35%" r="70%">
          <stop offset="0" stop-color="#ffffff" />
          <stop offset="0.35" stop-color="#cfd3e6" />
          <stop offset="1" stop-color="#5b5f78" />
        </radialGradient>
        <pattern id="tiles" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
          <rect width="6" height="6" fill="none" stroke="rgba(30,30,50,0.35)" stroke-width="0.6" />
        </pattern>
      </defs>
      {#each cats as c, i}
        {const mid = $derived(point(i * seg + seg / 2, 64))}
        <path d={slice(i)} fill={c.color} fill-opacity="0.22" stroke={c.color} stroke-width="1.6" />
        <g transform="translate({mid[0]} {mid[1]}) rotate({i * seg + seg / 2})">
          <text class="ico" y="-4" text-anchor="middle" fill={c.color}>{c.icon}</text>
          <text class="lbl" y="9" text-anchor="middle" fill="#fff">{c.short}</text>
        </g>
      {/each}
      <circle cx="100" cy="100" r="27" fill="url(#ball)" />
      <circle cx="100" cy="100" r="27" fill="url(#tiles)" />
      <circle cx="100" cy="100" r="27" fill="none" stroke="rgba(255,255,255,0.6)" stroke-width="1" />
    </svg>
  </div>

  {#if done && chosen}
    <div class="result" style="--c:{chosen.color}">
      <span class="small muted">Kategorie</span>
      <strong>{chosen.icon} {chosen.label}</strong>
    </div>
    <div class="row center-row">
      <button class="btn primary big" onclick={() => setPhase('playing')}>▶ Song abspielen</button>
    </div>
  {:else}
    <p class="center muted">Runde {g.round} von {g.setup.bingoRounds}</p>
    <div class="row center-row">
      <button class="btn cyan big" onclick={doSpin} disabled={spinning}>
        {spinning ? 'Dreht …' : '🪩 Kugel drehen'}
      </button>
    </div>
  {/if}
</section>

<style>
  .spin {
    display: grid;
    gap: 22px;
    justify-items: center;
  }
  .wheel-wrap {
    position: relative;
    width: min(460px, 78vw, 52vh);
    aspect-ratio: 1;
  }
  .wheel {
    width: 100%;
    height: 100%;
    transition: transform 3.6s cubic-bezier(0.12, 0.8, 0.12, 1);
    filter: drop-shadow(0 0 24px rgba(167, 116, 255, 0.45));
  }
  .pointer {
    position: absolute;
    top: -10px;
    left: 50%;
    transform: translateX(-50%);
    width: 0;
    height: 0;
    border-left: 18px solid transparent;
    border-right: 18px solid transparent;
    border-top: 30px solid #fff;
    filter: drop-shadow(0 0 10px #fff);
    z-index: 2;
  }
  .ico {
    font-size: 15px;
    font-weight: 900;
    font-family: var(--display);
  }
  .lbl {
    font-size: 8.5px;
    font-weight: 800;
    font-family: var(--body);
  }
  .result {
    display: grid;
    justify-items: center;
    gap: 4px;
    padding: 16px 30px;
    border-radius: var(--radius);
    border: 3px solid var(--c);
    background: color-mix(in srgb, var(--c) 18%, transparent);
    box-shadow: 0 0 30px color-mix(in srgb, var(--c) 60%, transparent);
    animation: pop 0.5s cubic-bezier(0.2, 1.5, 0.4, 1) both;
  }
  .result strong {
    font-family: var(--display);
    font-weight: 400;
    font-size: clamp(1.8rem, 5vw, 2.8rem);
    color: var(--c);
    text-shadow: 0 0 16px var(--c);
  }
  .center-row {
    justify-content: center;
  }
  @keyframes pop {
    from {
      transform: scale(0.5);
      opacity: 0;
    }
  }
</style>
