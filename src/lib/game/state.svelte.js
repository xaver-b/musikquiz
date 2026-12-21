// Spielzustand (wird im localStorage gesichert, damit nichts verloren geht).
import { allSongs, songById } from '../library.js';
import { createDeck, drawNext, filterSongs } from './deck.js';
import { scoreAnswer, ranking } from './scoring.js';
import { createCard, spinCategory, markField, unmarkField, findBingo, canMarkAny } from './bingo.js';
import { isCorrectSlot, insertCard } from './timeline.js';

const K_GAME = 'mq.game';
const K_SETUP = 'mq.lastSetup';
const K_PLAYERS = 'mq.lastPlayers';

export const PLAYER_COLORS = ['#ff2bd6', '#22e6ff', '#b6ff3b', '#ffe14d', '#ff8a3d', '#a774ff'];

export const MODES = {
  stopp: {
    label: 'Stopp!',
    icon: '✋',
    text: 'Song läuft, alle schreiben. Wer alles hat, ruft „Stopp!“ – kurzer Countdown, dann wird aufgedeckt.',
  },
  schnell: {
    label: 'Schnell erkennen',
    icon: '⚡',
    text: 'Der Song läuft nur ein paar Sekunden. Dann wird sofort aufgedeckt.',
  },
  bingo: {
    label: 'Musik-Bingo',
    icon: '🎯',
    text: 'Kugel drehen, Kategorie erraten, Feld in der Farbe ankreuzen. Wer zuerst eine Reihe voll hat, ruft BINGO!',
  },
  zeitleiste: {
    label: 'Zeitleiste',
    icon: '📅',
    text: 'Reihum ordnet jeder den Song auf seiner Zeitleiste ein. Wer zuerst genug Karten hat, gewinnt.',
  },
};

export const DEFAULT_SETUP = {
  mode: 'stopp',
  filters: { decades: [], genres: [], languages: [] },
  sources: { builtin: true, custom: true },
  countdown: 5,
  snippet: 10,
  points: { title: 3, artist: 3, words: 3 },
  end: { type: 'rounds', rounds: 10, target: 60 },
  bingoLevel: 'leicht', // 'leicht' | 'schwer'
  bingoCards: 'app', // 'app' = Karten in der App, 'papier' = eigene Karten auf dem Tisch
  bingoRounds: 20,
  timelineGoal: 8,
};

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

export function loadSetup() {
  const s = read(K_SETUP, {});
  return {
    ...DEFAULT_SETUP,
    ...s,
    filters: { ...DEFAULT_SETUP.filters, ...(s.filters || {}) },
    sources: { ...DEFAULT_SETUP.sources, ...(s.sources || {}) },
    points: { ...DEFAULT_SETUP.points, ...(s.points || {}) },
    end: { ...DEFAULT_SETUP.end, ...(s.end || {}) },
  };
}

export function loadLastPlayers() {
  return read(K_PLAYERS, []);
}

// Alte Bingo-Spiele (4×4-Karten von vor dem Glücksrad) passen nicht mehr zum neuen Ablauf
function loadGame() {
  const g = read(K_GAME, null);
  if (g?.setup?.mode === 'bingo' && !g.setup.bingoLevel) return null;
  return g;
}

export const store = $state({ game: loadGame() });

export function save() {
  if (store.game) localStorage.setItem(K_GAME, JSON.stringify($state.snapshot(store.game)));
  else localStorage.removeItem(K_GAME);
}

export function availableSongs(setup) {
  return filterSongs(allSongs(setup.sources), setup.filters);
}

/** Neues Spiel. players: [{ name, color }] */
export function newGame(setup, players) {
  localStorage.setItem(K_SETUP, JSON.stringify(setup));
  localStorage.setItem(K_PLAYERS, JSON.stringify(players.map(({ name, color }) => ({ name, color }))));

  const songs = availableSongs(setup);
  let deck = createDeck(songs);
  const played = [];

  const ps = players.map((p, i) => ({
    id: `p${i + 1}`,
    name: p.name.trim() || `Spieler ${i + 1}`,
    color: p.color,
    score: 0,
    card: setup.mode === 'bingo' ? createCard(setup.bingoLevel) : null,
    timeline: [],
  }));

  // Zeitleiste: jeder startet mit einer aufgedeckten Karte
  if (setup.mode === 'zeitleiste') {
    for (const p of ps) {
      const r = drawNext(deck, played);
      if (!r.id) break;
      const s = songById(r.id);
      p.timeline = [{ songId: s.id, year: s.year }];
      played.push(r.id);
      deck = r.deck;
    }
  }

  store.game = {
    setup,
    players: ps,
    deck,
    played,
    round: 0,
    turn: 0,
    current: null,
    history: [],
    finished: false,
    winners: [],
    endReason: null,
    startedAt: Date.now(),
  };
  nextRound();
}

/** Zieht den nächsten Song oder beendet das Spiel, wenn der Stapel leer ist. */
export function nextRound() {
  const g = store.game;
  if (!g || g.finished) return;
  const r = drawNext(g.deck, g.played);
  if (!r.id) {
    finish('deck');
    return;
  }
  g.deck = r.deck;
  g.played.push(r.id);
  g.round += 1;
  if (g.setup.mode === 'zeitleiste' && g.round > 1) g.turn = (g.turn + 1) % g.players.length;
  g.current = {
    songId: r.id,
    phase: g.setup.mode === 'bingo' ? 'spin' : 'playing',
    category: null,
    answers: Object.fromEntries(
      g.players.map((p) => [p.id, { title: false, artist: false, words: false, genre: false, yearGuess: '' }]),
    ),
    results: null,
    credits: null,
    marked: {},
    slot: null,
    correct: null,
  };
  save();
}

/** Song konnte nicht abgespielt werden: ohne Wertung überspringen. */
export function skipSong() {
  const g = store.game;
  if (!g) return;
  g.round -= 1;
  if (g.setup.mode === 'zeitleiste' && g.round > 0) g.turn = (g.turn - 1 + g.players.length) % g.players.length;
  nextRound();
}

export function setPhase(phase) {
  if (!store.game?.current) return;
  store.game.current.phase = phase;
  save();
}

export function currentSong() {
  const id = store.game?.current?.songId;
  return id ? songById(id) : null;
}

// ---------- Stopp & Schnell ----------

export function previewScore(playerId) {
  const g = store.game;
  return scoreAnswer(g.current.answers[playerId], currentSong(), g.setup.points);
}

export function commitScores() {
  const g = store.game;
  const song = currentSong();
  const results = {};
  for (const p of g.players) {
    const r = scoreAnswer(g.current.answers[p.id], song, g.setup.points);
    results[p.id] = r;
    p.score += r.total;
  }
  g.current.results = results;
  g.current.phase = 'scored';
  g.history.push({ songId: song.id, results });
  save();
}

/** Prüft nach einer gewerteten Runde, ob das Spiel vorbei ist. */
export function checkEnd() {
  const g = store.game;
  const { end } = g.setup;
  if (end.type === 'rounds' && g.round >= end.rounds) return finish('rounds');
  if (end.type === 'target' && g.players.some((p) => p.score >= end.target)) return finish('target');
  if (!g.deck.length) return finish('deck');
  nextRound();
}

// ---------- Bingo ----------

/** Kugel drehen: legt die Kategorie dieser Runde fest. */
export function spin() {
  const g = store.game;
  const r = spinCategory(g.setup.bingoLevel);
  g.current.category = r.category.id;
  save();
  return r;
}

export function toggleCorrect(playerId) {
  const a = store.game.current.answers[playerId];
  a.correct = !a.correct;
  save();
}

/** Nach dem Aufdecken: Wer richtig lag, darf ein Feld in der Farbe ankreuzen. */
export function commitBingo() {
  const g = store.game;
  const song = currentSong();
  const cat = g.current.category;
  const credits = {};
  for (const p of g.players) credits[p.id] = g.current.answers[p.id].correct ? { [cat]: 1 } : {};
  g.current.credits = credits;
  g.history.push({ songId: song.id, category: cat, credits: $state.snapshot(credits) });
  if (g.setup.bingoCards === 'papier') {
    // Eigene Karten: Jeder kreuzt auf dem Tisch an, die App zählt nur mit.
    for (const p of g.players) if (g.current.answers[p.id].correct) p.score += 1;
    save();
    return bingoNext();
  }
  g.current.phase = 'mark';
  save();
}

/** Papier-Modus: Jemand ruft BINGO! */
export function declareBingo(playerIds) {
  const g = store.game;
  g.winners = playerIds;
  finish('bingo');
}

function bingoNext() {
  const g = store.game;
  if (g.round >= (g.setup.bingoRounds || 20)) return finish('rounds');
  if (!g.deck.length) return finish('deck');
  nextRound();
}

export function toggleMark(playerId, index) {
  const g = store.game;
  const p = g.players.find((x) => x.id === playerId);
  const credits = g.current.credits[playerId] || {};
  const marked = (g.current.marked ??= {});
  const key = `${playerId}:${index}`;
  let r;
  if (p.card[index].marked) {
    // Nur Kreuze aus dieser Runde dürfen zurückgenommen werden
    if (!marked[key]) return false;
    r = unmarkField(p.card, index, credits);
    if (r.ok) delete marked[key];
  } else {
    r = markField(p.card, index, credits);
    if (r.ok) marked[key] = true;
  }
  if (!r.ok) return false;
  p.card = r.card;
  g.current.credits[playerId] = r.credits;
  save();
  return true;
}

export function canStillMark(playerId) {
  const g = store.game;
  const p = g.players.find((x) => x.id === playerId);
  return canMarkAny(p.card, g.current.credits?.[playerId] || {});
}

export function finishMarking() {
  const g = store.game;
  // Punktestand im Bingo = Anzahl Kreuze (für die Rangliste, falls niemand Bingo hat)
  for (const p of g.players) p.score = p.card.filter((f) => f.marked).length;
  const winners = g.players.filter((p) => findBingo(p.card)).map((p) => p.id);
  if (winners.length) {
    g.winners = winners;
    return finish('bingo');
  }
  bingoNext();
}

// ---------- Zeitleiste ----------

export function activePlayer() {
  const g = store.game;
  return g.players[g.turn % g.players.length];
}

export function chooseSlot(slot) {
  store.game.current.slot = slot;
  save();
}

export function revealTimeline() {
  const g = store.game;
  const song = currentSong();
  const p = activePlayer();
  const correct = isCorrectSlot(p.timeline, g.current.slot, song.year);
  g.current.correct = correct;
  g.current.phase = 'reveal';
  if (correct) {
    p.timeline = insertCard(p.timeline, { songId: song.id, year: song.year });
    p.score = p.timeline.length;
  }
  g.history.push({ songId: song.id, player: p.id, correct });
  save();
}

export function continueTimeline() {
  const g = store.game;
  const winner = g.players.find((p) => p.timeline.length >= g.setup.timelineGoal);
  if (winner) {
    g.winners = [winner.id];
    return finish('timeline');
  }
  if (!g.deck.length) return finish('deck');
  nextRound();
}

// ---------- Ende ----------

export function finish(reason) {
  const g = store.game;
  g.finished = true;
  g.endReason = reason;
  if (!g.winners.length) {
    const r = ranking(g.players);
    g.winners = r.filter((p) => p.place === 1).map((p) => p.id);
  }
  if (g.current) g.current.phase = 'done';
  save();
}

export function quitGame() {
  store.game = null;
  save();
}

export function standings() {
  return ranking(store.game?.players ?? []);
}
