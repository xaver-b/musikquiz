<script>
  let { playing = true, bars = 14 } = $props();
  // feste, "zufällig" wirkende Werte, damit die Balken nicht synchron hüpfen
  const seeds = $derived(
    Array.from({ length: bars }, (_, i) => ({
    d: 0.55 + ((i * 37) % 23) / 40,
    delay: -((i * 53) % 17) / 20,
    hue: i / (bars - 1),
  })),
  );
</script>

<div class={['eq', { paused: !playing }]} aria-label={playing ? 'Musik läuft' : 'Musik pausiert'} role="img">
  {#each seeds as s}
    <span
      style="animation-duration:{s.d}s; animation-delay:{s.delay}s; --h:{s.hue}"
    ></span>
  {/each}
</div>

<style>
  .eq {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: clamp(5px, 1.2vw, 12px);
    height: clamp(120px, 26vh, 260px);
    width: 100%;
  }
  span {
    width: clamp(10px, 2.6vw, 26px);
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--pink) calc((1 - var(--h)) * 100%), var(--cyan)),
      #fff
    );
    box-shadow:
      0 0 18px color-mix(in srgb, var(--pink) calc((1 - var(--h)) * 100%), var(--cyan)),
      0 0 40px color-mix(in srgb, var(--pink) calc((1 - var(--h)) * 100%), var(--cyan));
    transform-origin: bottom;
    animation: bounce ease-in-out infinite alternate;
    transform: scaleY(0.15);
  }
  .paused span {
    animation-play-state: paused;
    opacity: 0.45;
  }
  @keyframes bounce {
    0% {
      transform: scaleY(0.12);
    }
    30% {
      transform: scaleY(0.75);
    }
    55% {
      transform: scaleY(0.35);
    }
    80% {
      transform: scaleY(1);
    }
    100% {
      transform: scaleY(0.5);
    }
  }
</style>
