// Starts the page: loads the game, draws the view, keeps the header and timers up to date.
import { energyInterval } from '../game.js';
import { drawBuddy, hug } from './buddy.js';
import { connect, isLocal } from './api.js';
import { onChange, send, openCard, refresh, setGame, state } from './core.js';
import { openHelp } from './aide.js';
import { clock, esc, icon } from './markup.js';
import { startFoil } from './foil.js';
import { startMenus } from './menus.js';
import { runningQuests } from './missions.js';
import { drawNews, startNews } from './news.js';
import { startPins } from './preferences.js';
import { findSecret } from './secrets.js';
import { cloverPage, isOpen, secrets } from '../secrets.js';

const root = document.getElementById('view');
const page = document.body.dataset.page;
let view;

function draw() {
  const focused = document.activeElement?.id && root.contains(document.activeElement) ? document.activeElement : undefined;
  const selection = focused?.matches('input[type="search"], input[type="text"]') ? focused.selectionStart : undefined;
  const typed = new Map([...root.querySelectorAll('input[id], select[id]')].filter(field => field.dataset.keep !== undefined).map(field => [field.id, field.value]));
  const scrolls = new Map([...root.querySelectorAll('[data-scroll]')].map(box => [box.dataset.scroll, box.scrollLeft]));
  root.innerHTML = view.render();
  // Hornswoggle hides under one page of the site each day, once his sentence is out.
  if (isOpen(state.game.player, 'under-ring') && cloverPage(state.game.player.daily.date) === page) {
    root.insertAdjacentHTML('beforeend', `<button type="button" class="peek" data-peek aria-label="Il y a quelqu’un ici">${icon('clover', 22)}</button>`);
  }
  // The two green letters of DX: the D on the collection, the X on the profile.
  const letter = { collection: 'D', joueur: 'X' }[page];
  if (letter && isOpen(state.game.player, '2010-dx') && !state.game.player.road?.letters?.includes(letter)) {
    root.insertAdjacentHTML('beforeend', `<button type="button" class="peek letter" data-letter="${letter}" aria-label="Une lettre verte">${letter}</button>`);
  }
  // The laptop of the anonymous General Manager beeps on the ranking.
  if (page === 'classement' && isOpen(state.game.player, '2011-gm')) {
    root.insertAdjacentHTML('beforeend', `<button type="button" class="peek laptop" data-laptop aria-label="Un ordinateur portable bipe">${icon('laptop', 22)}</button>`);
  }
  // The hidden objects of the secrets from 2012 on, one on each page they hide on, until clicked.
  for (const { id, unlock } of secrets) {
    if (!unlock?.pages?.includes(page) || !isOpen(state.game.player, id) || state.game.player.road?.later?.clicks?.[id]?.includes(page)) continue;
    root.insertAdjacentHTML('beforeend', `<button type="button" class="peek" data-later="${id}" aria-label="${esc(unlock.label)}">${icon(unlock.icon, 22)}</button>`);
  }
  for (const [id, value] of typed) { const field = document.getElementById(id); if (field) field.value = value; }
  for (const box of root.querySelectorAll('[data-scroll]')) box.scrollLeft = scrolls.get(box.dataset.scroll) ?? 0;
  if (focused) {
    const field = document.getElementById(focused.id);
    field?.focus({ preventScroll: true });
    if (selection !== undefined) field?.setSelectionRange(selection, selection);
  }
}

function drawHeader() {
  drawBuddy();
  const { player } = state.game;
  document.getElementById('hdr-coins').textContent = player.coins.toLocaleString('fr-FR');
  document.getElementById('hdr-avatar').textContent = player.name.slice(0, 2).toUpperCase();
  document.getElementById('menu-name').textContent = player.name;
  document.getElementById('floater-energy').textContent = player.road?.bonus ? `${player.energy}+${player.road.bonus}` : `${player.energy}/10`;
  document.getElementById('floater-bar').style.width = player.energy * 10 + '%';
  drawNews();
  document.getElementById('local-note').hidden = !isLocal();
  // Without a server the robot is the only other player: the leaderboard is hidden.
  document.body.classList.toggle('is-local', isLocal());
}

let refreshing = false;
async function tick() {
  for (const item of document.querySelectorAll('[data-until]')) item.textContent = clock(Number(item.dataset.until) - Date.now());
  const { player, auctions } = state.game;
  const now = Date.now();
  const due = (player.energy < 10 && now >= player.tick + energyInterval) || auctions.some(auction => !auction.closed && auction.ends <= now);
  if (due && !refreshing) {
    refreshing = true;
    await refresh();
    setTimeout(() => { refreshing = false; }, 3000);
  }
}

document.addEventListener('click', event => {
  const { target } = event;
  if (!state.game || target.closest('dialog')) return;
  if (target.closest('[data-peek]')) { findSecret('under-ring'); return; }
  if (target.closest('[data-laptop]')) { findSecret('2011-gm'); return; }
  const friend = target.closest('[data-hug]');
  if (friend) { hug(friend); return; }
  const help = target.closest('[data-help]');
  if (help) { openHelp(help.dataset.help); return; }
  const hidden = target.closest('[data-later]');
  if (hidden) { findSecret(hidden.dataset.later, { answer: page }); return; }
  const letter = target.closest('[data-letter]');
  if (letter) { send({ type: 'secret-find', id: '2010-dx', answer: letter.dataset.letter }, `Un ${letter.dataset.letter} vert, peint sur le mur…`); return; }
  const button = target.closest('[data-act]');
  if (button) { view.actions?.[button.dataset.act]?.(button, draw); return; }
  const card = target.closest('[data-card]');
  if (card) openCard(card.dataset.card);
}, true);
root.addEventListener('input', event => { const name = event.target.dataset.input; if (name) view.inputs?.[name]?.(event.target.value, draw); });
root.addEventListener('submit', event => {
  event.preventDefault();
  view.forms?.[event.target.dataset.form]?.(new FormData(event.target), event.target, draw);
});

startMenus();
startNews();
startFoil();
try {
  const data = await connect();
  // Views read the catalogue as soon as they load, so it must be there first.
  view = await import(`./views/${page}.js`);
  setGame(data);
  startPins(runningQuests().map(({ id }) => id));
  view.start?.(draw);
  draw();
  drawHeader();
  onChange(() => { draw(); drawHeader(); });
  setInterval(tick, 1000);
  setInterval(() => { if (!document.hidden) refresh(); }, 8000);
} catch (error) {
  console.error(error);
  root.innerHTML = `<h1 class="h-page">Le jeu ne démarre pas</h1><p class="lead">${esc(error.message)}</p><button type="button" class="btn-white" onclick="location.reload()">Réessayer</button>`;
}
