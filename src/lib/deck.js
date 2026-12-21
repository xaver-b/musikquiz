// Zieh-Logik: zufällig, ohne Wiederholung, mit Neu-Mischen. Rein und testbar.

export function decadeOf(year) {
  return Math.floor(year / 10) * 10;
}

export function decadeLabel(decade) {
  if (decade < 2000) return `${String(decade).slice(2)}er`;
  return `${decade}er`;
}

/**
 * Zieht eine zufällige ID, die noch nicht in `played` steht.
 * Sind alle gespielt, wird neu gemischt (played beginnt von vorn) und reshuffled=true gemeldet.
 * Zurück: { id, played, reshuffled } mit neuer played-Liste (Eingabe bleibt unverändert).
 */
export function drawRandom(allIds, played = [], rng = Math.random) {
  if (!allIds.length) return { id: null, played: [], reshuffled: false };
  const all = new Set(allIds);
  let done = new Set(played.filter((id) => all.has(id)));
  let reshuffled = false;
  if (done.size >= all.size) {
    done = new Set();
    reshuffled = true;
  }
  const rest = allIds.filter((id) => !done.has(id));
  const id = rest[Math.floor(rng() * rest.length)];
  return { id, played: [...done, id], reshuffled };
}

// --- dünne localStorage-Hülle ---
const K_PLAYED = 'mq.played';
const K_SNIPPET = 'mq.snippet';

export function loadPlayed() {
  try {
    const v = JSON.parse(localStorage.getItem(K_PLAYED));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function savePlayed(list) {
  try {
    localStorage.setItem(K_PLAYED, JSON.stringify(list));
  } catch {
    /* Speicher voll oder gesperrt: egal */
  }
}

export function resetPlayed() {
  savePlayed([]);
}

export const SNIPPETS = [10, 15, 20, 30, 0];

export function loadSnippet() {
  const n = Number(localStorage.getItem(K_SNIPPET));
  return localStorage.getItem(K_SNIPPET) !== null && SNIPPETS.includes(n) ? n : 15;
}

export function saveSnippet(n) {
  try {
    localStorage.setItem(K_SNIPPET, String(n));
  } catch {
    /* egal */
  }
}
