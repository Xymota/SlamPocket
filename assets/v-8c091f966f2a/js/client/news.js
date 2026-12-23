// The notifications: the list under the bell, and the small windows that slide in when something is done or received.
import { allGoals, cardTitle, isHeld, onSent, send, state, tell } from './core.js';
import { esc, icon } from './markup.js';
import { reached, received, waiting } from './news-list.js';
import { boostySize } from './preferences.js';

const dismissedKey = 'slampocket-dismissed';
/** Ids already shown in a window. Without it, everything counts as known: a game in progress does not start with a flood. */
const announcedKey = 'slampocket-announced';
/** What was reached or received lately, the newest first. */
const recentKey = 'slampocket-recent';
const recentSize = 12;
const showFor = 7000;
const narrow = matchMedia('(max-width: 1023px)');

function kept(key) {
  try { return JSON.parse(localStorage.getItem(key)) ?? undefined; } catch { return undefined; }
}
const keep = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const box = () => document.getElementById('news');
const helpers = () => ({ goals: allGoals(), cardTitle, boosty: boostySize() !== 'non' });

function openNotices() {
  const hidden = new Set(kept(dismissedKey));
  return waiting(state.game, helpers()).filter(({ id }) => !hidden.has(id));
}

function remember(items, fresh) {
  const at = Date.now();
  keep(recentKey, [...items.map(({ icon: name, title, text, href }) => ({ icon: name, title, text, href, at, fresh })), ...(kept(recentKey) ?? [])].slice(0, recentSize));
}

// --- The bell ---

function ago(at) {
  const minutes = Math.floor((Date.now() - at) / 60_000);
  if (minutes < 1) return 'À l’instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  if (minutes < 1440) return `Il y a ${Math.floor(minutes / 60)} h`;
  const days = Math.floor(minutes / 1440);
  return `Il y a ${days} jour${days > 1 ? 's' : ''}`;
}
const line = ({ icon: name, title, text, href }) => `<a href="${esc(href)}"><span class="news-ic">${icon(name, 18)}</span><span class="news-txt"><b>${esc(title)}</b><span>${esc(text)}</span></span></a>`;
const claimButton = ({ id, claim }) => (claim ? `<button type="button" class="btn-green-sm" data-claim="${esc(id)}">Récupérer</button>` : '');
const closeButton = (attribute, label) => `<button type="button" class="notif-x" ${attribute} aria-label="${label}">${icon('x', 16)}</button>`;

/** Draws the list under the bell, then shows what is new. */
export function drawNews() {
  // A booster is being opened: nothing moves before its end.
  if (isHeld()) return;
  const list = openNotices();
  const recent = kept(recentKey) ?? [];
  document.getElementById('notif-dot').hidden = !list.length && !recent.some(({ fresh }) => fresh);
  document.getElementById('notif-clear').hidden = !list.length && !recent.length;
  document.getElementById('notif-list').innerHTML = [
    ...list.map(notice => `<li>${line(notice)}${claimButton(notice)}${closeButton(`data-dismiss="${esc(notice.id)}"`, 'Effacer')}</li>`),
    ...(recent.length ? ['<li class="notif-sub">Récemment</li>'] : []),
    ...recent.map(item => `<li class="past">${line(item)}<time>${ago(item.at)}</time></li>`),
  ].join('') || '<li class="muted">Rien de neuf pour l’instant.</li>';
  // A reward taken from its page has nothing to offer in its window any more.
  const ids = new Set(list.map(({ id }) => id));
  for (const item of box().querySelectorAll('[data-notice]')) if (!ids.has(item.dataset.notice)) item.remove();
  announceSoon();
}

function dismiss(ids) {
  keep(dismissedKey, [...new Set([...(kept(dismissedKey) ?? []), ...ids])].slice(-300));
  tell(drawNews);
}

// --- The windows ---

/** Slides a window in. It leaves on its own, unless the pointer or the focus is on it. */
function pop(item, waits) {
  const element = document.createElement('div');
  element.className = 'news-item' + (waits ? '' : ' got');
  if (waits) element.dataset.notice = item.id;
  element.innerHTML = line(item) + (waits ? claimButton(item) : '') + closeButton('data-news-close', 'Fermer');
  box().append(element);
  let timer;
  const leave = () => { clearTimeout(timer); timer = setTimeout(() => element.remove(), showFor); };
  const stay = () => clearTimeout(timer);
  element.addEventListener('pointerenter', stay);
  element.addEventListener('pointerleave', leave);
  element.addEventListener('focusin', stay);
  element.addEventListener('focusout', leave);
  leave();
  const most = narrow.matches ? 2 : 4;
  while (box().children.length > most) box().firstElementChild.remove();
}

/** Rewards received, waiting for their window. */
let gifts = [];
let planned = false;
function announceSoon() {
  if (planned) return;
  planned = true;
  // A command may open a window right after its reply: it comes first.
  setTimeout(() => { planned = false; announce(); }, 60);
}

/** Shows what is new, once no window of the game is open and the page is visible. */
function announce() {
  if (isHeld() || document.hidden || document.querySelector('dialog[open]')) return;
  const { boosty } = helpers();
  const notices = waiting(state.game, helpers());
  const facts = reached(state.game.player, { boosty });
  const all = [...notices, ...facts].map(({ id }) => id);
  const known = kept(announcedKey);
  if (String(known) !== String(all)) keep(announcedKey, all);
  const shown = gifts.map(item => [item, false]);
  gifts = [];
  if (known) {
    const hidden = new Set([...known, ...(kept(dismissedKey) ?? [])]);
    const isNew = ({ id }) => !hidden.has(id);
    const newFacts = facts.filter(isNew);
    if (newFacts.length) remember(newFacts, true);
    shown.push(...notices.filter(isNew).map(item => [item, true]), ...newFacts.map(item => [item, false]));
    if (newFacts.length) drawNews();
  }
  const most = narrow.matches ? 2 : 4;
  const fits = shown.length > most ? most - 1 : most;
  for (const [item, waits] of shown.slice(0, fits)) pop(item, waits);
  const more = shown.length - fits;
  if (more > 0) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'news-item news-more';
    element.dataset.newsMore = '';
    element.textContent = `Et ${more} autre${more > 1 ? 's' : ''} sous la cloche`;
    box().append(element);
    setTimeout(() => element.remove(), showFor);
  }
}

export function startNews() {
  onSent((command, before, after, result) => {
    const news = received(command, before, after, result, helpers());
    if (!news) return;
    remember([news], false);
    if (!news.shown) gifts.push(news);
    drawNews();
  });
  // Capture: a dialog does not send its « close » up to the page.
  document.addEventListener('close', () => { if (state.game) announceSoon(); }, true);
  document.addEventListener('visibilitychange', () => { if (state.game) announceSoon(); });
  document.addEventListener('click', event => {
    const { target } = event;
    if (!state.game) return;
    const notice = target.closest('[data-dismiss]');
    if (notice) { event.stopPropagation(); dismiss([notice.dataset.dismiss]); return; }
    const claim = target.closest('[data-claim]');
    if (claim) {
      event.stopPropagation();
      const command = openNotices().find(({ id }) => id === claim.dataset.claim)?.claim;
      if (command) send(command);
      return;
    }
    if (target.closest('[data-news-close]')) { target.closest('.news-item').remove(); return; }
    if (target.closest('[data-news-more]')) { event.stopPropagation(); document.querySelector('[data-pop="pop-notif"]').click(); return; }
    if (target.closest('#notif-clear')) { keep(recentKey, []); dismiss(openNotices().map(({ id }) => id)); return; }
    if (target.closest('[data-pop="pop-notif"]') && document.getElementById('pop-notif').hidden) {
      // Everything is in the list: the windows leave, and what was reached is seen.
      box().replaceChildren();
      keep(recentKey, (kept(recentKey) ?? []).map(item => ({ ...item, fresh: false })));
      drawNews();
    }
  }, true);
}
