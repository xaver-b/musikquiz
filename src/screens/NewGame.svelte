<script>
  import { BINGO_LEVELS, levelCategories } from '../lib/game/bingo.js';
  import Stepper from '../components/Stepper.svelte';
  import { PLAYER_COLORS, MODES, loadSetup, loadLastPlayers, newGame, availableSongs, store } from '../lib/game/state.svelte.js';
  import { DECADES, GENRES, LANGUAGES, decadeLabel } from '../lib/game/deck.js';
  import { customPlaylists } from '../lib/library.js';
  import { resetPlayback } from '../lib/playback.svelte.js';
  import { go } from '../lib/ui.svelte.js';

  let step = $state(1);
  let setup = $state(loadSetup());
  const last = loadLastPlayers();
  let players = $state(
    last.length ? last : [{ name: '', color: PLAYER_COLORS[0] }, { name: '', color: PLAYER_COLORS[1] }],
  );
  const hasCustom = customPlaylists().length > 0;

  const count = $derived(availableSongs($state.snapshot(setup)).length);
  const namesOk = $derived(players.every((p) => p.name.trim()));

  function addPlayer() {
    if (players.length >= 6) return;
    const used = new Set(players.map((p) => p.color));
    players.push({ name: '', color: PLAYER_COLORS.find((c) => !used.has(c)) || PLAYER_COLORS[0] });
  }

  function cycleColor(p) {
    const others = new Set(players.filter((x) => x !== p).map((x) => x.color));
    let i = PLAYER_COLORS.indexOf(p.color);
    for (let k = 0; k < PLAYER_COLORS.length; k++) {
      i = (i + 1) % PLAYER_COLORS.length;
      if (!others.has(PLAYER_COLORS[i])) break;
    }
    p.color = PLAYER_COLORS[i];
  }

  function toggle(list, value) {
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1);
    else list.push(value);
  }

  function minNeeded() {
    if (setup.mode === 'zeitleiste') return players.length + 1;
    return 1;
  }

  function start() {
    if (store.game && !store.game.finished && !confirm('Das laufende Spiel wird dabei beendet. Weiter?')) return;
    resetPlayback();
    newGame($state.snapshot(setup), $state.snapshot(players));
    go('game');
  }
</script>

<div class="screen">
  <div class="row">
    <button class="btn small" onclick={() => (step === 1 ? go('home') : (step = 1))}>← Zurück</button>
    <span class="spacer"></span>
    <span class="muted">Schritt {step} von 2</span>
  </div>

  {#if step === 1}
    <h2 style="margin-top:16px">Wer spielt mit?</h2>
    <div class="grid players">
      {#each players as p, i}
        <div class="prow" style="--c:{p.color}">
          <button class="swatch" onclick={() => cycleColor(p)} aria-label="Farbe wechseln"></button>
          <input bind:value={p.name} placeholder="Name Spieler {i + 1}" maxlength="16" enterkeyhint="next" />
          {#if players.length > 1}
            <button class="icon-btn" onclick={() => players.splice(i, 1)} aria-label="Spieler entfernen">✕</button>
          {/if}
        </div>
      {/each}
    </div>
    <div class="row" style="margin-top:16px">
      <button class="btn" onclick={addPlayer} disabled={players.length >= 6}>＋ Spieler</button>
      <span class="muted small">1–6 Spieler · Farbkreis antippen = andere Farbe</span>
    </div>
    <div class="row" style="justify-content:flex-end; margin-top:26px">
      <button class="btn primary big" disabled={!namesOk} onclick={() => (step = 2)}>Weiter ▶</button>
    </div>
  {:else}
    <h2 style="margin-top:16px">Spielmodus</h2>
    <div class="modes">
      {#each Object.entries(MODES) as [id, m]}
        <button class={['mode', { on: setup.mode === id }]} onclick={() => (setup.mode = id)}>
          <span class="icon">{m.icon}</span>
          <strong>{m.label}</strong>
          <span class="small muted">{m.text}</span>
        </button>
      {/each}
    </div>

    <section class="panel opts">
      {#if setup.mode === 'stopp'}
        <div class="opt"><span>Countdown nach „Stopp!“</span><Stepper bind:value={setup.countdown} min={0} max={30} suffix=" s" /></div>
      {/if}
      {#if setup.mode === 'bingo'}
        <div class="opt">
          <span>Kartenseite</span>
          <div class="chips">
            {#each Object.entries(BINGO_LEVELS) as [id, lv]}
              <button class={['chip', { on: setup.bingoLevel === id }]} onclick={() => (setup.bingoLevel = id)}>{lv.label}</button>
            {/each}
          </div>
        </div>
        <div class="cats">
          {#each levelCategories(setup.bingoLevel) as c}
            <span class="catchip" style="--c:{c.color}">{c.label}</span>
          {/each}
        </div>
        <div class="opt">
          <span>Bingo-Karten</span>
          <div class="chips">
            <button class={['chip', { on: setup.bingoCards === 'app' }]} onclick={() => (setup.bingoCards = 'app')}>In der App</button>
            <button class={['chip', { on: setup.bingoCards === 'papier' }]} onclick={() => (setup.bingoCards = 'papier')}>Eigene Karten</button>
          </div>
        </div>
        <p class="muted small hint">
          {#if setup.bingoCards === 'app'}
            Jeder bekommt eine 5×5-Karte in der App und kreuzt auf dem iPad an. Die App erkennt das Bingo.
          {:else}
            Ihr spielt mit Karten auf dem Tisch (gekauft oder über „Karten drucken“). Wer Bingo hat, ruft es – oben auf „BINGO!“ tippen.
          {/if}
        </p>
        <div class="opt"><span>Runden</span><Stepper bind:value={setup.bingoRounds} min={1} max={100} /></div>
      {/if}
      {#if setup.mode === 'schnell' || setup.mode === 'bingo'}
        <div class="opt">
          <span>Song läuft</span>
          <div class="chips">
            {#each [10, 15, 20, 30] as sec}
              <button class={['chip', { on: setup.snippet === sec }]} onclick={() => (setup.snippet = sec)}>{sec} s</button>
            {/each}
            <Stepper bind:value={setup.snippet} min={3} max={90} suffix=" s" />
          </div>
        </div>
      {/if}
      {#if setup.mode === 'stopp' || setup.mode === 'schnell'}
        <div class="opt"><span>Punkte Titel</span><Stepper bind:value={setup.points.title} min={0} max={10} /></div>
        <div class="opt"><span>Punkte Interpret</span><Stepper bind:value={setup.points.artist} min={0} max={10} /></div>
        <div class="opt"><span>Punkte erste 5 Wörter</span><Stepper bind:value={setup.points.words} min={0} max={10} /></div>
        <div class="opt">
          <span>Spielende</span>
          <div class="chips">
            <button class={['chip', { on: setup.end.type === 'rounds' }]} onclick={() => (setup.end.type = 'rounds')}>Nach Runden</button>
            <button class={['chip', { on: setup.end.type === 'target' }]} onclick={() => (setup.end.type = 'target')}>Zielpunkte</button>
          </div>
        </div>
        {#if setup.end.type === 'rounds'}
          <div class="opt"><span>Anzahl Songs</span><Stepper bind:value={setup.end.rounds} min={1} max={100} /></div>
        {:else}
          <div class="opt"><span>Wer zuerst … Punkte hat</span><Stepper bind:value={setup.end.target} min={10} max={500} step={10} /></div>
        {/if}
      {/if}
      {#if setup.mode === 'zeitleiste'}
        <div class="opt"><span>Karten zum Sieg</span><Stepper bind:value={setup.timelineGoal} min={3} max={20} /></div>
      {/if}
    </section>

    <h2>Songs</h2>
    <section class="panel opts">
      <div class="opt col">
        <span>Jahrzehnte <small class="muted">(nichts gewählt = alle)</small></span>
        <div class="chips">
          {#each DECADES as d}
            <button class={['chip', { on: setup.filters.decades.includes(d) }]} onclick={() => toggle(setup.filters.decades, d)}>{decadeLabel(d)}</button>
          {/each}
        </div>
      </div>
      <div class="opt col">
        <span>Musikrichtungen</span>
        <div class="chips">
          {#each GENRES as gn}
            <button class={['chip', { on: setup.filters.genres.includes(gn) }]} onclick={() => toggle(setup.filters.genres, gn)}>{gn}</button>
          {/each}
        </div>
      </div>
      <div class="opt col">
        <span>Sprachen</span>
        <div class="chips">
          {#each LANGUAGES as l}
            <button class={['chip', { on: setup.filters.languages.includes(l.id) }]} onclick={() => toggle(setup.filters.languages, l.id)}>{l.label}</button>
          {/each}
        </div>
      </div>
      {#if hasCustom}
        <div class="opt col">
          <span>Quellen</span>
          <div class="chips">
            <button class={['chip', { on: setup.sources.builtin }]} onclick={() => (setup.sources.builtin = !setup.sources.builtin)}>Standard-Liste</button>
            <button class={['chip', { on: setup.sources.custom }]} onclick={() => (setup.sources.custom = !setup.sources.custom)}>Eigene Playlists</button>
          </div>
        </div>
      {/if}
      <p class={['count', { bad: count < minNeeded() }]}>{count} Songs passen</p>
    </section>

    <div class="row" style="justify-content:flex-end; margin-top:10px">
      <button class="btn primary big" disabled={count < minNeeded()} onclick={start}>Los geht's! 🎶</button>
    </div>
  {/if}
</div>

<style>
  .players {
    max-width: 640px;
  }
  .prow {
    display: flex;
    gap: 12px;
    align-items: center;
  }
  .prow input {
    border-color: color-mix(in srgb, var(--c) 60%, transparent);
    font-size: 1.25rem;
    font-weight: 700;
  }
  .swatch {
    flex: none;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--c);
    box-shadow: 0 0 18px var(--c);
    border: 3px solid rgba(255, 255, 255, 0.6);
  }
  .modes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 14px;
    margin-bottom: 18px;
  }
  .mode {
    display: grid;
    gap: 6px;
    text-align: left;
    padding: 18px;
    border-radius: var(--radius);
    border: 2px solid var(--line);
    background: var(--panel);
    align-content: start;
  }
  .mode strong {
    font-family: var(--display);
    font-weight: 400;
    font-size: 1.2rem;
  }
  .mode .icon {
    font-size: 2rem;
  }
  .mode.on {
    border-color: var(--pink);
    background: rgba(255, 43, 214, 0.12);
    box-shadow: 0 0 24px rgba(255, 43, 214, 0.35);
  }
  .opts {
    display: grid;
    gap: 16px;
    margin-bottom: 22px;
  }
  .opt {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    font-weight: 600;
  }
  .opt.col {
    display: grid;
    justify-content: stretch;
  }
  .count {
    font-family: var(--display);
    color: var(--lime);
    margin: 0;
  }
  .count.bad {
    color: var(--red);
  }
  .cats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .catchip {
    border: 2px solid var(--c);
    color: var(--c);
    border-radius: 999px;
    padding: 4px 10px;
    font-weight: 700;
    font-size: 0.9rem;
  }
  .hint {
    margin: 0;
  }
</style>
