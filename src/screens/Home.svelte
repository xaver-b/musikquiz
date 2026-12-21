<script>
  import { isLoggedIn, getClientId } from '../lib/spotify/auth.js';
  import { go, toast } from '../lib/ui.svelte.js';
  import { allSongs } from '../lib/songs.js';
  import {
    loadPlayed, savePlayed, loadSnippet, saveSnippet, SNIPPETS,
    DECADES, GENRES, LANGS, decadeLabel, loadFilter, saveFilter, filterSongs,
  } from '../lib/deck.js';
  import Equalizer from '../components/Equalizer.svelte';

  const loggedIn = isLoggedIn();
  const hasClient = !!getClientId();

  let snippet = $state(loadSnippet());
  let played = $state(loadPlayed());
  let filter = $state(loadFilter());

  const songs = allSongs();
  const pool = $derived(filterSongs(songs, filter));
  const playedCount = $derived.by(() => {
    const ids = new Set(pool.map((s) => s.id));
    return played.filter((id) => ids.has(id)).length;
  });

  function toggle(key, value) {
    const list = filter[key];
    filter = { ...filter, [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    saveFilter(filter);
  }
  function all(key) {
    filter = { ...filter, [key]: [] };
    saveFilter(filter);
  }
  function countFor(key, value) {
    return filterSongs(songs, { ...filter, [key]: [value] }).length;
  }

  function choose(n) {
    snippet = n;
    saveSnippet(n);
  }

  function reshuffle() {
    const ids = new Set(pool.map((s) => s.id));
    played = played.filter((id) => !ids.has(id));
    savePlayed(played);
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
    <button class="btn primary big block" onclick={() => go('play')} disabled={!pool.length}>▶ Los geht's</button>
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

  <section class="pick">
    <div class="group">
      <h2>Jahrzehnte</h2>
      <div class="chips">
        <button class={['chip', { on: !filter.decades.length }]} onclick={() => all('decades')}>Alle</button>
        {#each DECADES as d (d)}
          <button class={['chip', { on: filter.decades.includes(d) }]} onclick={() => toggle('decades', d)}>
            {decadeLabel(d)} <small>{countFor('decades', d)}</small>
          </button>
        {/each}
      </div>
    </div>
    <div class="group">
      <h2>Genres</h2>
      <div class="chips">
        <button class={['chip', { on: !filter.genres.length }]} onclick={() => all('genres')}>Alle</button>
        {#each GENRES as g (g)}
          <button class={['chip', { on: filter.genres.includes(g) }]} onclick={() => toggle('genres', g)}>
            {g} <small>{countFor('genres', g)}</small>
          </button>
        {/each}
      </div>
    </div>
    <div class="group">
      <h2>Sprache</h2>
      <div class="chips">
        <button class={['chip', { on: !filter.langs.length }]} onclick={() => all('langs')}>Alle</button>
        {#each LANGS as l (l.id)}
          <button class={['chip', { on: filter.langs.includes(l.id) }]} onclick={() => toggle('langs', l.id)}>
            {l.label} <small>{countFor('langs', l.id)}</small>
          </button>
        {/each}
      </div>
    </div>
    <p class={['total', { none: !pool.length }]}>
      {#if pool.length}<strong>{pool.length}</strong> Songs in der Auswahl
      {:else}Keine Songs für diese Auswahl – bitte etwas anderes antippen.{/if}
    </p>
  </section>

  <div class="more">
    <p class="muted">{playedCount} von {pool.length} Songs gespielt</p>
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
  .pick {
    display: grid;
    gap: 16px;
    width: 100%;
  }
  .group {
    display: grid;
    gap: 8px;
    justify-items: center;
  }
  .group h2 {
    font-size: 1.1rem;
    color: var(--muted);
    margin: 0;
  }
  .group .chips {
    justify-content: center;
  }
  .chip small {
    opacity: 0.55;
    font-weight: 600;
    margin-left: 4px;
  }
  .total {
    margin: 0;
    font-size: 1.1rem;
  }
  .total strong {
    color: var(--yellow);
  }
  .total.none {
    color: var(--yellow);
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
