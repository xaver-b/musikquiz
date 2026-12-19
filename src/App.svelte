<script>
  import Home from './screens/Home.svelte';
  import Settings from './screens/Settings.svelte';
  import NewGame from './screens/NewGame.svelte';
  import Game from './screens/Game.svelte';
  import Songs from './screens/Songs.svelte';
  import Import from './screens/Import.svelte';
  import Print from './screens/Print.svelte';
  import Help from './screens/Help.svelte';
  import { ui } from './lib/ui.svelte.js';

  const screens = { home: Home, settings: Settings, newgame: NewGame, game: Game, songs: Songs, import: Import, print: Print, help: Help };
  const Screen = $derived(screens[ui.screen] || Home);
</script>

<Screen />

{#if ui.toast}
  <div class="toast {ui.toast.kind}" role="status">{ui.toast.text}</div>
{/if}

<style>
  .toast {
    position: fixed;
    left: 50%;
    bottom: calc(24px + env(safe-area-inset-bottom, 0px));
    transform: translateX(-50%);
    background: #22163a;
    border: 2px solid var(--cyan);
    box-shadow: 0 0 24px rgba(34, 230, 255, 0.4);
    padding: 14px 22px;
    border-radius: 16px;
    z-index: 100;
    max-width: min(90vw, 640px);
    font-weight: 600;
    animation: up 0.25s ease;
  }
  .toast.error {
    border-color: var(--red);
    box-shadow: 0 0 24px rgba(255, 77, 109, 0.4);
  }
  @keyframes up {
    from {
      transform: translate(-50%, 20px);
      opacity: 0;
    }
  }
</style>
