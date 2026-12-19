// Navigation zwischen den Bildschirmen und kurze Hinweise.
export const ui = $state({
  screen: 'home',
  overlay: null, // 'scores' | 'cards' | 'menu' | null
  toast: null,
});

let toastTimer;

export function go(screen) {
  ui.screen = screen;
  ui.overlay = null;
  window.scrollTo({ top: 0 });
}

export function toast(text, kind = 'info', ms = 3500) {
  ui.toast = { text, kind };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (ui.toast = null), ms);
}

// Bildschirm wach halten, damit kein Sperrbildschirm mit Songtitel erscheint.
let lock = null;
let wantLock = false;

async function acquire() {
  try {
    if ('wakeLock' in navigator && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener?.('release', () => (lock = null));
    }
  } catch {
    lock = null;
  }
}

export function keepAwake(on) {
  wantLock = on;
  if (on && !lock) acquire();
  if (!on && lock) {
    lock.release().catch(() => {});
    lock = null;
  }
}

document.addEventListener('visibilitychange', () => {
  if (wantLock && document.visibilityState === 'visible' && !lock) acquire();
});
