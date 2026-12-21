<script>
  import { builtinSongs, setOverride, getOverrides } from '../lib/library.js';
  import { resolveSong, getCached, setCached } from '../lib/spotify/resolve.js';
  import { parseTrackId } from '../lib/spotify/api.js';
  import { playTrack, pause } from '../lib/spotify/player.js';
  import { isLoggedIn } from '../lib/spotify/auth.js';
  import { go, toast } from '../lib/ui.svelte.js';
  import { store } from '../lib/game/state.svelte.js';

  let songs = $state(builtinSongs());
  let filter = $state('unsicher');
  let query = $state('');
  let cacheTick = $state(0);
  let progress = $state(null);
  let stopRun = false;
  let playingId = $state(null);

  const loggedIn = isLoggedIn();

  function info(s) {
    cacheTick;
    if (s.spotifyId) return { id: s.spotifyId, fixed: true };
    return getCached(s.id);
  }

  function spotifyYear(s) {
    const i = info(s);
    return i?.releaseDate ? Number(i.releaseDate.slice(0, 4)) : null;
  }

  let limit = $state(100);
  $effect(() => {
    filter;
    query;
    limit = 100;
  });
  const page = $derived(shown.slice(0, limit));
  const shown = $derived.by(() => {
    cacheTick;
    const q = query.trim().toLowerCase();
    return songs.filter((s) => {
      if (q && !`${s.title} ${s.artist} ${s.year}`.toLowerCase().includes(q)) return false;
      if (filter === 'unsicher') return s.yearUncertain || s.firstWordsUncertain;
      if (filter === 'fehlt') return !info(s);
      if (filter === 'abweichung') {
        const y = spotifyYear(s);
        return y && y < s.year;
      }
      return true;
    });
  });

  async function findAll() {
    if (!loggedIn) return toast('Bitte zuerst bei Spotify anmelden.', 'error');
    stopRun = false;
    const todo = songs.filter((s) => !info(s));
    progress = { done: 0, total: todo.length, missing: 0 };
    for (const s of todo) {
      if (stopRun) break;
      try {
        const r = await resolveSong(s);
        if (!r) progress.missing++;
      } catch (e) {
        toast(e.message, 'error');
        break;
      }
      progress.done++;
      cacheTick++;
      await new Promise((r) => setTimeout(r, 120));
    }
    toast(`Fertig: ${progress.done - progress.missing} gefunden, ${progress.missing} nicht gefunden.`);
    progress = null;
  }

  async function retry(s) {
    try {
      const r = await resolveSong(s, { force: true });
      cacheTick++;
      toast(r ? 'Gefunden.' : 'Nicht gefunden – bitte Link einfügen.');
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  function setLink(s) {
    const input = prompt(`Spotify-Link für „${s.title}“ einfügen (in Spotify: Teilen → Link kopieren):`);
    if (input === null) return;
    const id = parseTrackId(input);
    if (!id) return toast('Das ist kein Spotify-Track-Link.', 'error');
    setCached(s.id, { id, manual: true });
    cacheTick++;
  }

  function setYear(s, value) {
    const y = Number(value);
    if (!Number.isInteger(y) || y < 1950 || y > 2030) return;
    setOverride(s.id, { year: y, yearUncertain: false });
    songs = builtinSongs();
  }

  function setWords(s, value) {
    setOverride(s.id, { firstWords: value.trim(), firstWordsUncertain: false });
    songs = builtinSongs();
  }

  async function listen(s) {
    const i = info(s);
    if (!i) return;
    try {
      if (playingId === s.id) {
        await pause();
        playingId = null;
      } else {
        await playTrack(i.id);
        playingId = s.id;
      }
    } catch (e) {
      toast(e.message, 'error');
    }
  }

  // Gesamte Liste inkl. gefundener IDs und Korrekturen als JSON herunterladen
  function exportJson() {
    const out = songs.map((s) => {
      const i = info(s);
      const { source, ...rest } = s;
      return { ...rest, spotifyId: i?.id || null };
    });
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'songs.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  const overrides = $derived.by(() => {
    songs;
    return getOverrides();
  });
</script>

<div class="screen">
  <div class="row"><button class="btn small" onclick={() => go('home')}>← Zurück</button></div>
  <h2 style="margin-top:16px">Songliste prüfen</h2>
  <p class="notice">
    ⚠ Hier stehen Titel und Interpreten – <strong>nicht während des Spiels</strong> öffnen.
    {#if store.game && !store.game.finished}Es läuft gerade ein Spiel!{/if}
  </p>

  <div class="panel tools">
    <div class="row">
      <button class="btn primary" onclick={findAll} disabled={!!progress || !loggedIn}>🔍 Fehlende Spotify-Songs suchen</button>
      {#if progress}
        <span>{progress.done} / {progress.total}</span>
        <button class="btn small" onclick={() => (stopRun = true)}>Stopp</button>
      {/if}
      <button class="btn" onclick={exportJson}>⬇ Liste exportieren (JSON)</button>
    </div>
    {#if !loggedIn}<p class="small muted">Zum Suchen und Anhören erst in den Einstellungen anmelden.</p>{/if}
    <div class="chips" style="margin-top:12px">
      <button class={['chip', { on: filter === 'unsicher' }]} onclick={() => (filter = 'unsicher')}>Unsicher markiert</button>
      <button class={['chip', { on: filter === 'abweichung' }]} onclick={() => (filter = 'abweichung')}>Spotify-Jahr früher</button>
      <button class={['chip', { on: filter === 'fehlt' }]} onclick={() => (filter = 'fehlt')}>Ohne Spotify-Treffer</button>
      <button class={['chip', { on: filter === 'alle' }]} onclick={() => (filter = 'alle')}>Alle ({songs.length})</button>
    </div>
    <input style="margin-top:12px" placeholder="Suchen …" bind:value={query} />
  </div>

  <p class="muted small">{shown.length} Songs. „Spotify-Jahr früher“ heißt: Spotify kennt eine Veröffentlichung vor unserem Jahr – dann lohnt ein Blick.</p>

  <div class="list">
    {#each page as s (s.id)}
      {const i = $derived(info(s))}
      {const sy = $derived(spotifyYear(s))}
      <div class="item">
        <div class="main">
          <strong>{s.title}</strong> <span class="muted">– {s.artist}</span>
          <div class="small">
            {s.genre} · {s.language}
            {#if s.yearUncertain}<span class="badge">Jahr unsicher</span>{/if}
            {#if s.firstWordsUncertain}<span class="badge">Text unsicher</span>{/if}
            {#if !s.firstWords}<span class="badge bad">ohne Textanfang</span>{/if}
            {#if overrides[s.id]}<span class="badge ok">korrigiert</span>{/if}
          </div>
          {#if s.note}<div class="small muted">ℹ {s.note}</div>{/if}
          <div class="small spot">
            {#if i?.name}
              Spotify: {i.name} – {i.artists} <span class="muted">({i.album}, {i.releaseDate})</span>
              {#if sy && sy < s.year}<span class="badge bad">Spotify: {sy}</span>{/if}
            {:else if i}
              Spotify-ID: {i.id} {i.manual ? '(von Hand)' : ''}
            {:else}
              <span class="muted">Noch kein Spotify-Treffer</span>
            {/if}
          </div>
          <input
            class="words"
            value={s.firstWords}
            placeholder="Erste 5 Wörter"
            onchange={(e) => setWords(s, e.currentTarget.value)}
          />
        </div>
        <div class="side">
          <input
            class="year"
            inputmode="numeric"
            value={s.year}
            aria-label="Jahr"
            onchange={(e) => setYear(s, e.currentTarget.value)}
          />
          <div class="row">
            {#if i}<button class="btn small" onclick={() => listen(s)} disabled={!loggedIn}>{playingId === s.id ? '⏸' : '▶'}</button>{/if}
            <button class="btn small" onclick={() => retry(s)} disabled={!loggedIn}>↻</button>
            <button class="btn small" onclick={() => setLink(s)}>🔗</button>
          </div>
        </div>
      </div>
    {/each}
    {#if shown.length > limit}
      <button class="btn block" onclick={() => (limit += 200)}>Weitere {Math.min(200, shown.length - limit)} anzeigen ({shown.length - limit} übrig)</button>
    {/if}
  </div>
</div>

<style>
  .tools {
    margin: 16px 0;
  }
  .list {
    display: grid;
    gap: 10px;
  }
  .item {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 14px;
    padding: 14px;
    border-radius: 16px;
    background: var(--panel);
    border: 1px solid var(--line);
  }
  .item .badge {
    margin-left: 6px;
  }
  .spot {
    margin-top: 4px;
  }
  .words {
    margin-top: 8px;
    min-height: 44px;
    padding: 8px 12px;
    font-size: 0.95rem;
  }
  .side {
    display: grid;
    gap: 8px;
    justify-items: end;
    align-content: start;
  }
  .year {
    width: 6ch;
    text-align: center;
    font-family: var(--display);
    font-size: 1.2rem;
  }
</style>
