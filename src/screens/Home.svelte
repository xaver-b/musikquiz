<script>
  import songs from '../data/songs.json';
  import { isLoggedIn, getClientId } from '../lib/spotify/auth.js';
  import { go, toast } from '../lib/ui.svelte.js';
  import { loadPlayed, resetPlayed, loadSnippet, saveSnippet, SNIPPETS } from '../lib/deck.js';
  import Equalizer from '../components/Equalizer.svelte';

  const loggedIn = isLoggedIn();
  const hasClient = !!getClientId();

  let snippet = $state(loadSnippet());
  let playedCount = $state(loadPlayed().length);

  function choose(n) {
    snippet = n;
    saveSnippet(n);
  }

  function reshuffle() {
    resetPlayed();
    playedCount = 0;
    toast('Neu gemischt!');
  }
</script>

<div class="screen home">
  <div class="hero">
    <div class="eq"><Equalizer bars={18} /></div>
    <h1 class="logo"><span class="neon-pink">MU</span><span class="neon-cyan">SIK</span></h1>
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
    <button class="btn primary big block" onclick={() => go('play')}>▶ Los geht's</button>
  </div>

  <div class="snippet">
    <h2>Song läuft</h2>
    <div class="chips">
      {#each SNIPPETS as n (n)}
        <button class={['chip', { on: snippet === n }]} onclick={() => choose(n)}>
          {n === 0 ? 'Ganz' : `${n} s`}
        </button>
      {/each}
    </div>
  </div>

  <div class="more">
    <p class="muted">{playedCount} von {songs.length} Songs gespielt</p>
    <div class="row more-btns">
      <button class="btn small" onclick={reshuffle} disabled={playedCount === 0}>Neu mischen</button>
      <button class="btn small" onclick={() => go('settings')}>⚙ Einstellungen</button>
    </div>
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
  .snippet {
    display: grid;
    gap: 10px;
    justify-items: center;
  }
  .snippet h2 {
    font-size: 1.1rem;
    color: var(--muted);
    margin: 0;
  }
  .snippet .chips {
    justify-content: center;
  }
  .more {
    display: grid;
    gap: 12px;
    justify-items: center;
  }
  .more-btns {
    justify-content: center;
  }
</style>
