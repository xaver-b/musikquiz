<script>
  import { decadeLabel, decadeOf } from '../lib/game/deck.js';
  import { categoryById, categoryAnswer } from '../lib/game/bingo.js';
  // category: im Bingo die gedrehte Kategorie (wird oben mit Antwort hervorgehoben)
  // onflip: Karte ist antippbar und dreht sich dann um
  let { song, flipped = false, compact = false, category = null, onflip = null } = $props();
  const cat = $derived(category ? categoryById[category] : null);
  const ACT = { band: 'Band', solo: 'Solo', duett: 'Duett' };

  // Inhalt der Rückseite erst beim Aufdecken erzeugen – vorher steht er nirgends im Dokument.
  const lyricsUrl = $derived(
    `https://www.google.com/search?q=${encodeURIComponent(`${song.title} ${song.artist} songtext`)}`,
  );
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class={['scene', { compact: compact, withcat: !!cat, tappable: onflip && !flipped }]} onclick={() => !flipped && onflip?.()}>
  <div class={['card', { flipped: flipped }]}>
    <div class="face front">
      <div class="disc"><span>?</span></div>
      <p class="muted">{onflip ? 'Tippe auf die Karte zum Umdrehen' : 'Tippe auf „Aufdecken“'}</p>
    </div>
    <div class="face back">
      {#if flipped}
      {#if cat}
        <div class="catbar" style="--c:{cat.color}">
          <span class="cl">{cat.label}</span>
          <span class="ca">{categoryAnswer(cat.id, song)}</span>
        </div>
      {/if}
      <div class="year">{song.year}</div>
      <div class="title">{song.title}</div>
      <div class="artist">{song.artist}</div>
      {#if cat}
        <!-- im Bingo keine Textzeile -->
      {:else if song.firstWords}
        <div class="words">„{song.firstWords} …“</div>
      {:else}
        <div class="words muted">(keine erste-5-Wörter-Wertung)</div>
      {/if}
      <div class="meta">
        <span>{decadeLabel(decadeOf(song.year))}</span>
        <span>{song.genre}</span>
        {#if song.act}<span>{ACT[song.act]}</span>{/if}
        {#if song.yearUncertain}<span class="badge" title={song.note || ''}>Jahr unsicher</span>{/if}
        {#if song.firstWordsUncertain}<span class="badge">Text unsicher</span>{/if}
      </div>
      <a class="lyrics" href={lyricsUrl} target="_blank" rel="noopener">Songtext nachschauen ↗</a>
      {/if}
    </div>
  </div>
</div>

<style>
  .scene {
    perspective: 1400px;
    width: min(560px, 100%);
    margin: 0 auto;
  }
  .card {
    position: relative;
    min-height: 360px;
    transform-style: preserve-3d;
    transition: transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .compact .card {
    min-height: 300px;
  }
  .withcat .card {
    min-height: 470px;
  }
  .tappable {
    cursor: pointer;
  }
  .tappable .card:active {
    transform: scale(0.97);
  }
  .catbar {
    width: 100%;
    display: grid;
    gap: 2px;
    padding: 10px 14px;
    margin-bottom: 8px;
    border-radius: 16px;
    border: 3px solid var(--c);
    background: color-mix(in srgb, var(--c) 22%, transparent);
    box-shadow: 0 0 22px color-mix(in srgb, var(--c) 55%, transparent);
  }
  .cl {
    font-weight: 800;
    color: var(--c);
    font-size: 1rem;
  }
  .ca {
    font-family: var(--display);
    font-size: clamp(1.5rem, 4.5vw, 2.2rem);
    line-height: 1.1;
    color: #fff;
  }
  .card.flipped {
    transform: rotateY(180deg);
  }
  .face {
    position: absolute;
    inset: 0;
    border-radius: 28px;
    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 26px;
    text-align: center;
  }
  .front {
    background:
      repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.03) 0 12px, transparent 12px 24px),
      linear-gradient(145deg, #2a0f45, #120822);
    border: 2px solid rgba(255, 43, 214, 0.5);
    box-shadow: 0 0 40px rgba(255, 43, 214, 0.3);
  }
  .disc {
    width: 170px;
    height: 170px;
    border-radius: 50%;
    background: radial-gradient(circle, #1a1a1a 0 18%, #333 19% 21%, #111 22% 100%);
    display: grid;
    place-items: center;
    box-shadow: 0 0 30px rgba(34, 230, 255, 0.4);
    margin-bottom: 18px;
  }
  .disc span {
    font-family: var(--display);
    font-size: 3.4rem;
    color: var(--cyan);
    text-shadow: 0 0 18px var(--cyan);
  }
  .back {
    transform: rotateY(180deg);
    background: linear-gradient(160deg, #1d0b33, #0f1f33);
    border: 2px solid rgba(34, 230, 255, 0.6);
    box-shadow: 0 0 50px rgba(34, 230, 255, 0.35);
    gap: 6px;
  }
  .year {
    font-family: var(--display);
    font-size: clamp(3.6rem, 10vw, 5.4rem);
    color: var(--yellow);
    text-shadow: 0 0 20px rgba(255, 225, 77, 0.7);
    line-height: 1;
  }
  .title {
    font-size: clamp(1.5rem, 4vw, 2.1rem);
    font-weight: 800;
    line-height: 1.15;
    color: var(--pink);
    text-shadow: 0 0 14px rgba(255, 43, 214, 0.6);
  }
  .artist {
    font-size: clamp(1.2rem, 3vw, 1.5rem);
    font-weight: 600;
    color: var(--cyan);
  }
  .words {
    font-style: italic;
    color: var(--lime);
    font-size: 1.15rem;
    margin-top: 4px;
  }
  .meta {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: center;
    margin-top: 6px;
    color: var(--muted);
    font-size: 0.95rem;
  }
  .meta span:not(.badge) {
    padding: 2px 10px;
    border: 1px solid var(--line);
    border-radius: 999px;
  }
  .lyrics {
    margin-top: 8px;
    font-size: 0.9rem;
  }
</style>
