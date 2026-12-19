<script>
  import { fetchPlaylist } from '../lib/spotify/playlist.js';
  import { parsePlaylistId } from '../lib/spotify/api.js';
  import { isLoggedIn } from '../lib/spotify/auth.js';
  import { addCustomSongs, customPlaylists, removeCustomPlaylist } from '../lib/library.js';
  import { GENRES, LANGUAGES } from '../lib/game/deck.js';
  import { go, toast } from '../lib/ui.svelte.js';

  let link = $state('');
  let loading = $state(false);
  let error = $state('');
  let result = $state(null); // { name, tracks: [...] }
  let lists = $state(customPlaylists());
  let defaultGenre = $state('Pop');
  let defaultLang = $state('en');

  async function load() {
    error = '';
    const id = parsePlaylistId(link);
    if (!id) {
      error = 'Das sieht nicht nach einem Playlist-Link aus. In Spotify: Playlist → ••• → Teilen → Link kopieren.';
      return;
    }
    loading = true;
    try {
      const pl = await fetchPlaylist(id);
      result = {
        name: pl.name,
        tracks: pl.tracks.map((t) => ({
          ...t,
          year: t.spotifyYear || '',
          genre: defaultGenre,
          language: defaultLang,
          firstWords: '',
          keep: true,
        })),
      };
    } catch (e) {
      error = e.message;
    } finally {
      loading = false;
    }
  }

  function applyDefaults() {
    for (const t of result.tracks) {
      t.genre = defaultGenre;
      t.language = defaultLang;
    }
  }

  function save() {
    const bad = result.tracks.filter((t) => t.keep && !(Number(t.year) >= 1900 && Number(t.year) <= 2030));
    if (bad.length) {
      toast(`${bad.length} Songs ohne gültiges Jahr – bitte ergänzen oder abwählen.`, 'error');
      return;
    }
    const songs = result.tracks
      .filter((t) => t.keep)
      .map((t) => ({
        id: `c_${t.spotifyId}`,
        spotifyId: t.spotifyId,
        title: t.title,
        artist: t.artist,
        year: Number(t.year),
        yearUncertain: Number(t.year) === t.spotifyYear,
        genre: t.genre,
        language: t.language,
        firstWords: t.firstWords.trim().split(/\s+/).slice(0, 5).join(' '),
        firstWordsUncertain: false,
        playlist: result.name,
      }));
    const n = addCustomSongs(songs);
    toast(`${n} Songs gespeichert.`);
    result = null;
    link = '';
    lists = customPlaylists();
  }

  function remove(name) {
    if (!confirm(`„${name}“ löschen?`)) return;
    removeCustomPlaylist(name);
    lists = customPlaylists();
  }
</script>

<div class="screen">
  <div class="row"><button class="btn small" onclick={() => go('home')}>← Zurück</button></div>
  <h2 style="margin-top:16px">Eigene Playlist importieren</h2>

  {#if !isLoggedIn()}
    <p class="notice">Bitte zuerst in den Einstellungen bei Spotify anmelden.</p>
  {/if}

  <details class="panel guide">
    <summary><strong>Wichtig: Nur eigene Playlists funktionieren</strong></summary>
    <p class="small">
      Seit Februar 2026 gibt Spotify neuen Entwickler-Apps nur noch den Inhalt von Playlists heraus, die dir
      gehören (oder bei denen du mitarbeitest). Für fremde Playlists wie „All Out 80s“:
    </p>
    <ol class="steps small">
      <li>Playlist in der Spotify-App öffnen.</li>
      <li>Alle Songs markieren (am Mac/PC: Strg/⌘+A) oder oben „•••“ → „Zu anderer Playlist hinzufügen“.</li>
      <li>„Neue Playlist“ wählen – jetzt gehört sie dir.</li>
      <li>Die neue Playlist → „•••“ → Teilen → Link kopieren → hier einfügen.</li>
    </ol>
  </details>

  <div class="panel">
    <label for="pl">Playlist-Link</label>
    <div class="row">
      <input id="pl" bind:value={link} placeholder="https://open.spotify.com/playlist/…" style="flex:1" autocapitalize="off" />
      <button class="btn primary" onclick={load} disabled={loading || !isLoggedIn()}>{loading ? 'Lade …' : 'Laden'}</button>
    </div>
    {#if error}<p class="notice" style="margin-top:12px">{error}</p>{/if}
  </div>

  {#if result}
    <div class="panel" style="margin-top:16px">
      <h3>{result.name} <span class="muted small">({result.tracks.length} Songs)</span></h3>
      <p class="notice small">
        Das vorgeschlagene Jahr ist das Album-Datum bei Spotify. Bei Best-of-Alben und Remastern ist das oft
        <strong>zu spät</strong> – bitte prüfen und korrigieren. Unveränderte Jahre werden als „unsicher“ markiert.
      </p>
      <div class="row" style="margin:12px 0">
        <span>Für alle:</span>
        <select bind:value={defaultGenre} style="width:auto">{#each GENRES as g}<option>{g}</option>{/each}</select>
        <select bind:value={defaultLang} style="width:auto">{#each LANGUAGES as l}<option value={l.id}>{l.label}</option>{/each}</select>
        <button class="btn small" onclick={applyDefaults}>Übernehmen</button>
      </div>
      <div class="tracks">
        {#each result.tracks as t}
          <div class={['trk', { off: !t.keep }]}>
            <input type="checkbox" bind:checked={t.keep} aria-label="Übernehmen" />
            <div class="ti">
              <strong>{t.title}</strong>
              <span class="muted small">{t.artist} · {t.album}</span>
              <input class="fw" bind:value={t.firstWords} placeholder="Erste 5 Wörter (optional)" />
            </div>
            <div class="meta">
              <input class="yr" inputmode="numeric" bind:value={t.year} aria-label="Jahr" />
              <select bind:value={t.genre}>{#each GENRES as g}<option>{g}</option>{/each}</select>
              <select bind:value={t.language}>{#each LANGUAGES as l}<option value={l.id}>{l.label}</option>{/each}</select>
            </div>
          </div>
        {/each}
      </div>
      <div class="row" style="justify-content:flex-end; margin-top:16px">
        <button class="btn ghost" onclick={() => (result = null)}>Abbrechen</button>
        <button class="btn primary" onclick={save}>Speichern</button>
      </div>
    </div>
  {/if}

  {#if lists.length}
    <h3 style="margin-top:26px">Gespeicherte Playlists</h3>
    <div class="grid">
      {#each lists as l}
        <div class="panel row">
          <strong>{l.name}</strong><span class="muted">{l.count} Songs</span>
          <span class="spacer"></span>
          <button class="btn small ghost" onclick={() => remove(l.name)}>Löschen</button>
        </div>
      {/each}
    </div>
  {/if}
</div>

<style>
  .guide {
    margin: 16px 0;
  }
  .guide summary {
    cursor: pointer;
    min-height: 40px;
  }
  .tracks {
    display: grid;
    gap: 8px;
  }
  .trk {
    display: grid;
    grid-template-columns: auto 1fr auto;
    gap: 12px;
    align-items: start;
    padding: 10px;
    border-radius: 14px;
    border: 1px solid var(--line);
  }
  .trk.off {
    opacity: 0.4;
  }
  .trk input[type='checkbox'] {
    width: 28px;
    height: 28px;
    min-height: 0;
    margin-top: 6px;
  }
  .ti {
    display: grid;
    gap: 2px;
  }
  .fw {
    min-height: 42px;
    padding: 6px 10px;
    font-size: 0.9rem;
    margin-top: 6px;
  }
  .meta {
    display: grid;
    gap: 6px;
    width: 170px;
  }
  .meta select,
  .yr {
    min-height: 42px;
    padding: 6px 10px;
    font-size: 0.9rem;
  }
  .yr {
    font-family: var(--display);
    text-align: center;
  }
  @media (max-width: 700px) {
    .trk {
      grid-template-columns: auto 1fr;
    }
    .meta {
      grid-column: 2;
      width: auto;
    }
  }
</style>
