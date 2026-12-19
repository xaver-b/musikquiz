import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { handleRedirect } from './lib/spotify/auth.js';
import { ui, go, toast } from './lib/ui.svelte.js';

async function start() {
  // Rückkehr vom Spotify-Login?
  const r = await handleRedirect();
  if (r.handled) {
    go('settings');
    if (r.error) toast(r.error, 'error', 7000);
    else toast('Mit Spotify verbunden! 🎉');
  }
  mount(App, { target: document.getElementById('app') });
}

start();
