<script>
  import { store, MODES } from '../lib/game/state.svelte.js';
  import { isLoggedIn, getClientId } from '../lib/spotify/auth.js';
  import { go } from '../lib/ui.svelte.js';
  import Equalizer from '../components/Equalizer.svelte';

  const loggedIn = isLoggedIn();
  const hasClient = !!getClientId();
  const g = $derived(store.game);
</script>

<div class="screen home">
  <div class="hero">
    <div class="eq"><Equalizer bars={18} /></div>
    <h1 class="logo"><span class="neon-pink">OHR</span><span class="neon-cyan">WURM</span></h1>
    <p class="tag">Das Familien-Musikquiz</p>
  </div>

  <button class={['status', { ok: loggedIn }]} onclick={() => go('settings')}>
    {#if loggedIn}
      <span class="led"></span> Mit Spotify verbunden
    {:else if !hasClient}
      ⚠ Spotify einrichten
    {:else}
      ⚠ Bei Spotify anmelden
    {/if}
  </button>

  <div class="main-actions">
    {#if g && !g.finished}
      <button class="btn cyan big block" onclick={() => go('game')}>
        ▶ Weiterspielen <span class="small">({MODES[g.setup.mode].label}, Song {g.round})</span>
      </button>
    {/if}
    <button class="btn primary big block" onclick={() => go('newgame')}>Neues Spiel</button>
  </div>

  <div class="more">
    <button class="btn" onclick={() => go('songs')}>🎵 Songliste prüfen</button>
    <button class="btn" onclick={() => go('import')}>➕ Playlist importieren</button>
    {#if g?.setup.mode === 'bingo'}
      <button class="btn" onclick={() => go('print')}>🖨 Bingo-Karten drucken</button>
    {/if}
    <button class="btn" onclick={() => go('help')}>❓ Anleitung</button>
    <button class="btn" onclick={() => go('settings')}>⚙ Einstellungen</button>
  </div>
</div>

<style>
  .home {
    display: grid;
    gap: 24px;
    justify-items: center;
    text-align: center;
    max-width: 760px;
  }
  .hero {
    position: relative;
    width: 100%;
    padding-top: 10px;
  }
  .eq {
    opacity: 0.35;
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-end;
    pointer-events: none;
  }
  .logo {
    position: relative;
    font-size: clamp(3.4rem, 13vw, 7.5rem);
    margin: 40px 0 0;
    letter-spacing: 0.04em;
  }
  .tag {
    position: relative;
    font-size: 1.3rem;
    color: var(--muted);
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }
  .status {
    padding: 10px 20px;
    border-radius: 999px;
    border: 2px solid var(--yellow);
    color: var(--yellow);
    background: rgba(255, 225, 77, 0.08);
    font-weight: 700;
    min-height: 50px;
  }
  .status.ok {
    border-color: var(--lime);
    color: var(--lime);
    background: rgba(182, 255, 59, 0.08);
  }
  .led {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--lime);
    box-shadow: 0 0 10px var(--lime);
    margin-right: 6px;
  }
  .main-actions {
    display: grid;
    gap: 14px;
    width: min(520px, 100%);
  }
  .more {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    justify-content: center;
  }
</style>
