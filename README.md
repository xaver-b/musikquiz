# Musik – das Familien-Musikquiz

Eine Web-App fürs iPad: Sie spielt über Spotify Songs auf der Bluetooth-Box ab, ohne Titel oder Interpret
zu verraten. Alle schreiben auf Papier mit, danach wird auf dem iPad aufgedeckt und die App zählt die Punkte.

**Modi:** Stopp! · Schnell erkennen · Musik-Bingo (echtes Glücksrad und Papierkarten auf dem Tisch, die App spielt den Song und dreht die Lösungskarte um; Druckvorlage Leicht/Schwer) · Zeitleiste

---

## Einrichtung Schritt für Schritt

### 1. App auf GitHub Pages veröffentlichen

1. Im Repo auf GitHub: **Settings → Pages → Build and deployment → Source: „GitHub Actions“** auswählen.
2. Einmal etwas auf den Branch `main` pushen (oder unter **Actions → „Auf GitHub Pages veröffentlichen“ → Run workflow**).
3. Nach 1–2 Minuten ist die App erreichbar unter
   `https://<dein-github-name>.github.io/<repo-name>/`, z. B. `https://xaver-b.github.io/musikquiz/`.

Diese Adresse brauchst du gleich als **Redirect-URI**. Sie muss **genau** so geschrieben sein,
mit `https://` und dem `/` am Ende.

### 2. Spotify-App im Developer Dashboard anlegen

Voraussetzungen seit Februar 2026: Das Konto, das die Entwickler-App anlegt, braucht **Spotify Premium**.
Pro Person gibt es eine Entwickler-App mit höchstens **5 Nutzern**. Für die Familie reicht das, denn angemeldet wird nur
das eine Konto auf dem iPad.

1. Öffne <https://developer.spotify.com/dashboard> und melde dich mit deinem Spotify-Konto an.
   Beim ersten Mal die Entwickler-Bedingungen akzeptieren (und ggf. die E-Mail bestätigen).
2. Klicke auf **„Create app“**.
3. Fülle aus:
   - **App name:** `Musik` (frei wählbar)
   - **App description:** `Familien-Musikquiz` (frei wählbar)
   - **Website:** kann leer bleiben (oder die GitHub-Pages-Adresse)
   - **Redirect URIs:** die Adresse aus Schritt 1, z. B. `https://xaver-b.github.io/musikquiz/`
     → eintippen und auf **„Add“** klicken
   - **Which API/SDKs are you planning to use?** → Haken bei **„Web API“**
     (das Web Playback SDK brauchen wir nicht)
4. Den Nutzungsbedingungen zustimmen und **„Save“** klicken.
5. In der neuen App auf **„Settings“** gehen und die **Client ID** kopieren.
   (Das *Client Secret* brauchst du **nicht**, die App nutzt PKCE ohne Secret.)
6. Unter **„User Management“** prüfen, ob dein eigenes Spotify-Konto (Name + E-Mail) eingetragen ist.
   Falls beim Anmelden später „User not registered“ o. ä. kommt: dich dort eintragen.
   Hier kommen auch die bis zu 4 weiteren Konten hin, falls mal jemand anders das Quiz mit seinem Spotify nutzen will.

### 3. Auf dem iPad einrichten

1. Safari öffnen → die GitHub-Pages-Adresse aufrufen.
2. **Teilen-Knopf → „Zum Home-Bildschirm“**. Ab jetzt die App **nur noch über das Home-Bildschirm-Symbol** öffnen.
   Die Home-Bildschirm-App hat einen eigenen Speicher, getrennt von Safari.
3. In der App: **Einstellungen →** Client-ID einfügen → **„Speichern“** → **„Mit Spotify anmelden“**.
   (Alternativ trage ich dir die Client-ID fest in `src/config.js` ein, dann entfällt das Einfügen.)
4. Box per Bluetooth mit dem iPad verbinden.
5. **Spotify-App** öffnen (gleiches Konto!), einen beliebigen Song starten und **laufen lassen**. Pausiert legt iOS Spotify schnell schlafen, dann fehlt das iPad in der Geräteliste.
6. Zurück in der Musik-App: **„Geräte suchen“** → das iPad auswählen → **„Testsong abspielen (geheim)“**.
   Die Musik kommt aus der Box, ein Titel wird nicht angezeigt.
7. In der Spotify-App: **Einstellungen → Wiedergabe → Autoplay ausschalten**, damit nach dem Song nicht einfach weitergespielt wird.
8. Optional: **Songliste prüfen → „Fehlende Spotify-Songs suchen“**. Bei über 2000 Songs dauert das lange (eher 20–30 Minuten).
   Nötig ist es nicht, denn jeder Song wird beim ersten Abspielen automatisch gesucht. Falsche Treffer (Live- oder Karaoke-Versionen) kannst du per 🔗 ersetzen.

### Was sich nicht verstecken lässt

Die App zeigt während des Songs nie Titel, Interpret oder Cover, und diese Daten stehen auch nicht im Seiteninhalt.
Diese Stellen steuert aber Spotify bzw. iOS, nicht diese App:

- **Sperrbildschirm und Kontrollzentrum** des iPads zeigen Titel und Cover. Die App hält das Display während des Spiels wach.
  Sicherer: *Einstellungen → Anzeige & Helligkeit → Automatische Sperre → Nie* für den Spieleabend.
- **Geführter Zugriff** (*Bedienungshilfen → Geführter Zugriff*) hält das iPad in der App, so wechselt niemand versehentlich zu Spotify.
- **Boxen mit Display** zeigen evtl. den Titel per Bluetooth an.
- **Andere Handys mit demselben Spotify-Konto** sehen „Wird auf iPad abgespielt“ mit Titel.
- Der Song landet im Spotify-Verlauf „Zuletzt gehört“.

---

## Spotify-Regeln seit Februar 2026 und was das für die App bedeutet

| Regel (Development Mode) | Auswirkung |
|---|---|
| Premium nötig, 1 Dev-App pro Person, max. 5 Nutzer | Passt, es wird nur ein Konto angemeldet. |
| Mehrere Tracks auf einmal abfragen, Top-Tracks, Neuerscheinungen und Popularity sind weg | Nicht gebraucht. Alle Song-Daten stehen in unserer eigenen `songs.json`. |
| Suche nur noch max. 10 Treffer pro Anfrage | Reicht, um die Track-IDs zu finden. |
| Playlist-Inhalte nur für **eigene** oder gemeinsame Playlists, Endpunkt `/playlists/{id}/items` | Fremde Playlists erst in eine eigene kopieren (Anleitung in der App). |
| Wiedergabe-Steuerung (`/me/player/...`) | Weiter nutzbar. Darauf baut die App auf. |

---

## Songliste

`src/data/songs.json` enthält 2157 Songs von 1958 bis 2025, davon 420 deutsche und 88 in anderen Sprachen. Felder:

```json
{
  "id": "s042",
  "spotifyId": null,
  "title": "Bohemian Rhapsody",
  "artist": "Queen",
  "year": 1975,
  "yearUncertain": false,
  "genre": "Rock",
  "language": "en",
  "firstWords": "Is this the real life",
  "firstWordsUncertain": false,
  "note": "optional: warum das Jahr unsicher ist"
}
```

- `year` ist das **Original-Erscheinungsjahr** (nicht das Remaster-Datum von Spotify).
- `spotifyId: null` heißt: Die App sucht den Song beim ersten Abspielen und merkt sich den Treffer.
  Über „Songliste prüfen → Liste exportieren“ lassen sich die gefundenen IDs fest eintragen.
- Welche Jahre und Textanfänge du nachprüfen solltest, steht in [SONGS-PRUEFEN.md](SONGS-PRUEFEN.md).

## Entwickeln

```bash
npm install
npm run dev      # lokaler Server
npm test         # Unit-Tests (Punkte, Bingo, Stapel, Spotify-Hilfsfunktionen)
npm run build    # Produktions-Build nach dist/
```

Hinweis: Spotify erlaubt als Redirect-URI kein `localhost`, nur `http://127.0.0.1:<port>/`. Für lokale Tests also
`http://127.0.0.1:5173/musikquiz/` zusätzlich im Dashboard eintragen und die App über diese Adresse öffnen.

### Aufbau

```
src/
├─ data/songs.json            kuratierte Songliste
├─ lib/game/                  Spiellogik ohne Oberfläche (getestet)
│  ├─ scoring.js              Punkte, Jahrestabelle, Rangliste
│  ├─ bingo.js                Karten, Kategorien, Kreuze, Gewinnlinien
│  ├─ deck.js                 Filter, Mischen, keine Wiederholung
│  ├─ timeline.js             Zeitleiste
│  └─ state.svelte.js         Spielablauf aller Modi (gespeichert im localStorage)
├─ lib/spotify/               PKCE-Login, API-Hülle, Connect-Steuerung, Suche, Playlist-Import
├─ lib/playback.svelte.js     Wiedergabe-Status für die Oberfläche (ohne Titel!)
├─ components/                Equalizer, Wendekarte, Countdown, Spielansichten
└─ screens/                   Start, Einstellungen, Neues Spiel, Spiel, Siegerehrung, Songliste, Import, Druck, Hilfe
```
