<script>
  import { onMount, untrack } from 'svelte';
  // Großer Countdown. Spielt bewusst keinen Ton ab: eigener Ton aus Safari
  // würde auf dem iPad die Spotify-Wiedergabe unterbrechen können.
  let { seconds = 5, label = '', ondone } = $props();
  let left = $state(untrack(() => seconds));

  onMount(() => {
    const t = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(t);
        ondone?.();
      }
    }, 1000);
    return () => clearInterval(t);
  });
</script>

<div class="wrap">
  {#if label}<div class="label">{label}</div>{/if}
  {#key left}
    <div class={['num', { last: left <= 3 }]}>{Math.max(left, 0)}</div>
  {/key}
</div>

<style>
  .wrap {
    display: grid;
    place-items: center;
    min-height: 50vh;
  }
  .label {
    font-family: var(--display);
    font-size: clamp(1.6rem, 5vw, 2.6rem);
    color: var(--pink);
    text-shadow: 0 0 20px rgba(255, 43, 214, 0.7);
    text-align: center;
  }
  .num {
    font-family: var(--display);
    font-size: clamp(9rem, 32vw, 18rem);
    line-height: 1;
    color: var(--cyan);
    text-shadow:
      0 0 30px var(--cyan),
      0 0 80px rgba(34, 230, 255, 0.6);
    animation: pop 1s ease-out both;
  }
  .num.last {
    color: var(--yellow);
    text-shadow:
      0 0 30px var(--yellow),
      0 0 80px rgba(255, 225, 77, 0.6);
  }
  @keyframes pop {
    0% {
      transform: scale(1.8);
      opacity: 0;
    }
    25% {
      transform: scale(1);
      opacity: 1;
    }
    85% {
      opacity: 1;
    }
    100% {
      transform: scale(0.85);
      opacity: 0.2;
    }
  }
</style>
