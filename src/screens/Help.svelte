<script>
  import { go } from '../lib/ui.svelte.js';
  import { YEAR_TABLE } from '../lib/game/scoring.js';
  import { BINGO_LEVELS } from '../lib/game/bingo.js';
</script>

<div class="screen help">
  <div class="row"><button class="btn small" onclick={() => go('home')}>← Zurück</button></div>
  <h2 style="margin-top:16px">Anleitung</h2>

  <section class="panel">
    <h3>Vor dem Spiel</h3>
    <ol class="steps">
      <li>Musikbox per Bluetooth mit dem iPad verbinden.</li>
      <li>Spotify-App öffnen, einen Song starten und laufen lassen, dann zum Quiz wechseln. (Autoplay in Spotify ausschalten!)</li>
      <li>Musik-App öffnen, „Neues Spiel“ – Spieler eintragen, Modus wählen.</li>
      <li>Jeder hat Zettel und Stift. Das iPad liegt in der Mitte.</li>
    </ol>
  </section>

  <section class="panel">
    <h3>✋ Stopp!</h3>
    <p>
      Der Song läuft. Alle schreiben <strong>Titel, Interpret, Erscheinungsjahr</strong> und die
      <strong>ersten 5 Wörter</strong> auf. Wer glaubt, alles zu haben, ruft „Stopp!“ und tippt auf den roten Knopf.
      Die Musik hält an, die anderen haben noch ein paar Sekunden. Dann wird aufgedeckt.
    </p>
    <p>
      Punkte (Standard): Titel 3, Interpret 3, erste 5 Wörter 3. Jahr:
      {#each YEAR_TABLE as r, i}{r.label} = {r.points}{i < YEAR_TABLE.length - 1 ? ', ' : ''}{/each}, sonst 0.
    </p>
    <p class="small muted">
      Bei den ersten 5 Wörtern entscheidet die Runde gemeinsam, ob es „richtig genug“ war. Über „Songtext
      nachschauen“ auf der Karte kann man den Text prüfen.
    </p>
  </section>

  <section class="panel">
    <h3>⚡ Schnell erkennen</h3>
    <p>Wie Stopp, aber der Song läuft nur ein paar Sekunden. Dann wird sofort aufgedeckt.</p>
  </section>

  <section class="panel">
    <h3>🎯 Musik-Bingo</h3>
    <p>
      Glücksrad und Bingo-Karten liegen echt auf dem Tisch – die App spielt nur den Song und deckt die Lösung auf.
    </p>
    <ol class="steps">
      <li><strong>Glücksrad drehen</strong> – es bleibt auf einer Kategorie stehen.</li>
      <li><strong>Song starten</strong> – die App spielt ihn so viele Sekunden, wie eingestellt (z. B. 10 oder 15).</li>
      <li>Jeder überlegt sich seine Antwort zur Kategorie.</li>
      <li><strong>„Karte umdrehen“</strong> – Jahr, Titel, Interpret, Jahrzehnt, Band/Solo und „Vor 2000“ erscheinen.</li>
      <li>Wer richtig lag, kreuzt auf seiner Papierkarte <strong>ein</strong> Feld in der Farbe der Kategorie an.</li>
      <li><strong>„Nächster Song“</strong> – weiter geht's. Wer zuerst eine Reihe, Spalte oder Diagonale voll hat, ruft <strong>BINGO!</strong></li>
    </ol>
    {#each Object.values(BINGO_LEVELS) as lv}
      <p style="margin:12px 0 6px"><strong>{lv.label}</strong></p>
      <div class="chips">
        {#each lv.categories as c}<span class="cat" style="--cc:{c.color}">{c.label}</span>{/each}
      </div>
    {/each}
    <p class="small muted" style="margin-top:12px">
      „Band oder Solo“: Ist es eine Band oder ein/e Solokünstler/in? „Vor 2000?“: Erschien der Song vor dem Jahr 2000?
      „Jahr ±4“: Das geschätzte Jahr darf höchstens 4 Jahre daneben liegen. Karten zum Ausdrucken gibt es im Menü
      unter „Bingo-Karten drucken“.
    </p>
  </section>

  <section class="panel">
    <h3>📅 Zeitleiste</h3>
    <p>
      Jeder startet mit einer aufgedeckten Karte. Reihum hört ein Spieler einen Song und tippt die Lücke auf seiner
      Zeitleiste an, in die der Song gehört. Richtig = Karte bleibt. Wer zuerst genug Karten hat, gewinnt.
    </p>
  </section>

  <section class="panel">
    <h3>Was man nicht verstecken kann</h3>
    <p class="small">
      Die App selbst zeigt während des Songs nie Titel oder Interpret. Aber: Sperrbildschirm und Kontrollzentrum des
      iPads, Boxen mit Display, die Spotify-App selbst und andere Handys mit demselben Spotify-Konto können den Titel
      anzeigen. Das steuert Spotify bzw. iOS. Tipps dazu stehen in den Einstellungen.
    </p>
  </section>
</div>

<style>
  .help section {
    margin-bottom: 16px;
  }
  .cat {
    padding: 6px 14px;
    border-radius: 999px;
    background: var(--cc);
    color: #0a0612;
    font-weight: 800;
  }
</style>
