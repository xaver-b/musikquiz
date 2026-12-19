// Zeitleisten-Modus: Songs nach Jahr einordnen.

/** Sortierte Kopie (nach Jahr). */
export function sortTimeline(cards) {
  return [...cards].sort((a, b) => a.year - b.year);
}

/**
 * Ist die Lücke `slot` (0 = ganz links, n = ganz rechts) für `year` richtig?
 * Gleiche Jahre gelten links und rechts als richtig.
 */
export function isCorrectSlot(timeline, slot, year) {
  const sorted = sortTimeline(timeline);
  const left = sorted[slot - 1];
  const right = sorted[slot];
  if (left && year < left.year) return false;
  if (right && year > right.year) return false;
  return true;
}

/** Fügt die Karte an der richtigen Stelle ein. */
export function insertCard(timeline, card) {
  return sortTimeline([...timeline, card]);
}
