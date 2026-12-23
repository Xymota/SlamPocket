// Shared state, commands, dialogs and card drawing for every page.
import { level, recycleRewards } from '../catalog.js';
import { friendLevel } from '../partner.js';
import { goalProgress, goals } from '../progress.js';
import { secrets } from '../secrets.js';
import { book, request } from './api.js';
import { foilOf } from './foil.js';
import { coin, esc, icon } from './markup.js';
import { boostySize } from './preferences.js';

export const state = { game: undefined, busy: false };
const listeners = new Set();
export const onChange = listener => listeners.add(listener);
const version = data => JSON.stringify([data.player, data.players, data.auctions, data.trades]);

export function setGame(data) {
  data.player.claims ??= {};
  const changed = !state.game || version(state.game) !== version(data);
  const known = state.game?.player.road?.secrets;
  const found = state.game ? secrets.filter(({ id }) => data.player.road?.secrets?.[id] && !known?.[id]) : [];
  const closer = state.game && friendLevel(data.player) > friendLevel(state.game.player) && boostySize() !== 'non';
  state.game = data;
  if (changed) tell(() => { for (const listener of listeners) listener(); });
  for (const { name } of found) tell(() => toast(`Secret découvert : ${name}. Va voir la page Arènes.`));
  if (closer) tell(() => toast(`Palier ${friendLevel(data.player)} atteint avec Boosty.`));
}

let held;
const tell = news => { if (held) held.push(news); else news(); };
/** While a booster is opened, the page keeps still: quests, counters and notices would give its cards away. */
export const holdNews = () => { held ??= []; };
/** Shows everything that happened since `holdNews`. */
export function releaseNews() {
  const news = held ?? [];
  held = undefined;
  for (const show of news) show();
}

/** Sends a command. Returns the reply, or undefined when the rules refuse it. */
export async function send(command, message) {
  if (state.busy) return undefined;
  state.busy = true;
  document.body.classList.add('is-busy');
  try {
    const data = await request(command);
    setGame(data);
    if (message) toast(message);
    return data;
  } catch (error) {
    toast(error.message, true);
    return undefined;
  } finally {
    state.busy = false;
    document.body.classList.remove('is-busy');
  }
}

export async function refresh() {
  if (state.busy) return;
  state.busy = true;
  try { setGame(await request()); } catch { /* keep the current view until the next refresh */ }
  finally { state.busy = false; }
}

export function toast(message, bad = false) {
  const item = document.createElement('p');
  item.className = 'toast' + (bad ? ' bad' : '');
  item.textContent = message;
  // An open dialog covers the page, so the message goes inside it.
  const host = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body;
  let stack = host.querySelector(':scope > .toasts');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toasts';
    stack.setAttribute('role', 'status');
    host.append(stack);
  }
  stack.append(item);
  setTimeout(() => item.remove(), 4500);
}

// One color per rarity level, so a good draw shows at a glance.
const rarityColors = [['#51647d', '#a9b8ca'], ['#0f7a4d', '#6ee7b0'], ['#1d4ed8', '#7cc4ff'], ['#6d28d9', '#d8a6ff'], ['#b45309', '#ffd34d'], ['#0a0a12', '#e11d74']];
const coverColors = ['#c8283c', '#2346ff', '#7c3aed', '#0f9d58', '#d97706', '#0e7490', '#be185d', '#334155'];
export const editionColor = id => coverColors[book.editions.findIndex(edition => edition.id === id) % coverColors.length];
/** Also knows the hidden editions: a player may own some of their cards. */
export const editionOf = id => [...book.editions, ...book.hidden].find(edition => edition.id === id);

export function cardInfo(id) {
  const card = book.byId.get(id);
  if (!card) return { id, name: 'Carte inconnue', label: '', series: '', rarity: 'Commune', level: 0 };
  return { ...card, name: card.subject, label: '#' + card.number, level: level(card) };
}
export const cardTitle = id => { const { label, name } = cardInfo(id); return `${label} ${name}`; };
/** Title with its edition, for lists that mix editions. */
export const fullTitle = id => `${cardTitle(id)} · ${editionOf(cardInfo(id).edition)?.name ?? ''}`;
export const owned = id => state.game.player.cards[id] ?? 0;
/** Copies that can be recycled, sold or traded: the last one stays in the collection. */
export const spare = id => Math.max(0, owned(id) - 1);
export const starMarks = card => (card.stars ? `<span class="star-marks" role="img" aria-label="${card.stars} étoile${card.stars > 1 ? 's' : ''}">${'★'.repeat(card.stars)}<i>${'★'.repeat(Math.max(0, 5 - card.stars))}</i></span>` : '');
/** Editions with stars show the category and the stars, the others their rarity. */
export const rarityTag = card => card.rate ? `<span class="rarity r${card.level}">${esc(card.series)}</span>${starMarks(card)}` : `<span class="rarity r${card.level}">${esc(card.rarity)}</span>`;

/** Attack and defense printed on the card, when they are known. */
const statLine = ({ stats = {} }) => {
  const parts = [['Attaque', stats.attack], ['Défense', stats.defense]].filter(([, value]) => value !== undefined);
  return parts.length ? `<p class="card-stats">${parts.map(([name, value]) => `<span>${name} <b>${esc(String(value))}</b></span>`).join('')}</p>` : '';
};

const initials = name => name.replace(/["'“”]/g, '').split(/\s+/).map(word => word[0]).join('').slice(0, 3).toUpperCase();

export function cardFace(id, { count, fresh, missing } = {}) {
  const { name, label, series, rarity, level: rank, image, stars, rate } = cardInfo(id);
  const [from, to] = rarityColors[rank];
  const foil = missing ? 0 : foilOf({ series });
  return `<span class="tcg r${rank}${missing ? ' missing' : ''}${foil ? ` foil foil-${foil}` : ''}${image && series === 'Ceinture' ? ' lying' : ''}" style="--c1:${from};--c2:${to}">
    <span class="tcg-top"><b>${esc(label)}</b>${count > 1 ? `<i>×${count}</i>` : ''}</span>
    <span class="tcg-art" aria-hidden="true">${esc(initials(name))}</span>
    <span class="tcg-name">${esc(name)}</span>
    <span class="tcg-series"><b>${esc(rate ? series : rarity)}</b> ${rate ? (stars ? '★'.repeat(stars) : '') : `· ${esc(series)}`}</span>
    ${image ? `<img class="tcg-photo" src="assets/cards/${esc(image)}" alt="" loading="lazy" draggable="false">` : ''}
    ${foil ? '<span class="foil-shine"></span><span class="foil-glare"></span>' : ''}
    ${fresh ? '<span class="tcg-new">Nouvelle</span>' : ''}
  </span>`;
}

/** The other side of a card, when its picture is known. */
const cardBack = ({ back, name }) => `<span class="tcg"><img class="tcg-photo" src="assets/cards/${esc(back)}" alt="Verso de la carte ${esc(name)}" draggable="false"></span>`;

const favoriteKey = 'slampocket-favorites';
let favorites;
const favoriteSet = () => {
  if (!favorites) { try { favorites = new Set(JSON.parse(localStorage.getItem(favoriteKey)) ?? []); } catch { favorites = new Set(); } }
  return favorites;
};
export const isFavorite = id => favoriteSet().has(id);
export function toggleFavorite(id) {
  const set = favoriteSet();
  if (!set.delete(id)) set.add(id);
  localStorage.setItem(favoriteKey, JSON.stringify([...set]));
}

let goalList;
export function allGoals() {
  goalList ??= goals(book);
  return goalList.map(goal => ({
    ...goal, ...goalProgress(goal, state.game.player), claimed: Object.hasOwn(state.game.player.claims, goal.id),
  }));
}

export const playerName = id => state.game.players.find(player => player.id === id)?.name ?? 'Joueur';

/** Opens a modal dialog. `actions` maps data-act names to handlers; `draw` can refresh the body. */
export function openDialog({ title, body, actions = {}, cls = '', onClose }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'modal card-hard ' + cls;
  dialog.setAttribute('aria-label', title);
  const draw = html => {
    dialog.querySelector('.modal-body').innerHTML = html;
  };
  dialog.innerHTML = `<div class="modal-head"><h2>${esc(title)}</h2><button type="button" class="note-x" data-act="close" aria-label="Fermer">${icon('x', 20)}</button></div><div class="modal-body"></div>`;
  draw(body);
  dialog.addEventListener('click', event => {
    if (event.target === dialog) return dialog.close();
    const button = event.target.closest('[data-act]');
    if (!button) return undefined;
    event.stopPropagation();
    if (button.dataset.act === 'close') return dialog.close();
    return actions[button.dataset.act]?.(button);
  });
  dialog.addEventListener('submit', event => {
    event.preventDefault();
    event.stopPropagation();
    actions[event.target.dataset.form]?.(new FormData(event.target));
  });
  dialog.addEventListener('close', () => { dialog.remove(); onClose?.(); });
  document.body.append(dialog);
  dialog.showModal();
  return { dialog, draw };
}

/** Card details, with what the player can do with it. */
export function openCard(id) {
  let turned = false;
  const body = () => {
    const card = cardInfo(id);
    const count = owned(id);
    const extra = spare(id);
    const holders = state.game.players.filter(player => player.id !== state.game.player.id && state.game.duplicatesByPlayer[player.id]?.includes(id));
    const lots = state.game.auctions.filter(auction => !auction.closed && auction.card === id && auction.seller !== state.game.player.id);
    return `<div class="card-sheet">${turned ? cardBack(card) : cardFace(id, { missing: !count })}
      <div class="sheet-info">
        <p>${rarityTag(card)} ${card.rate ? '' : esc(card.series)}<br><span class="muted">${esc(editionOf(card.edition)?.name ?? '')}${card.move ? ' · ' + esc(card.move) : ''}</span></p>
        ${statLine(card)}
        ${card.rate ? `<p class="muted">Elle tombe en moyenne une fois tous les <b>${Math.round(1 / card.rate)}</b> boosters.</p>` : ''}
        <p class="muted">${count ? `Tu en as <b>${count}</b>.` : 'Elle manque à ta collection.'}</p>
        ${card.back ? `<button type="button" class="btn-white" data-act="turn">${icon('undo-2', 16)}${turned ? 'Voir le recto' : 'Voir le verso'}</button>` : ''}
        <button type="button" class="btn-white" data-act="favorite">${icon('star', 16)}${isFavorite(id) ? 'Retirer des recherchées' : 'Marquer comme recherchée'}</button>
        ${extra ? `<button type="button" class="btn-white" data-act="recycle">${icon('recycle', 16)}Recycler un doublon (+${recycleRewards[card.rarity]} ${coin(16)})</button>` : ''}
        ${extra ? `<form data-form="sell" class="inline-form"><label>Prix de départ <input type="number" name="amount" min="1" max="10000" value="5" required></label><button class="btn-green-sm">${icon('gavel', 16)}Vendre</button></form>
        <a class="btn-white" href="echanges?offre=${encodeURIComponent(id)}">${icon('arrow-left-right', 16)}Proposer en échange</a>` : ''}
        ${!count && holders.length ? `<a class="btn-white" href="echanges?joueur=${encodeURIComponent(holders[0].id)}&voulue=${encodeURIComponent(id)}">${icon('arrow-left-right', 16)}L’échanger avec ${esc(holders[0].name)}</a>` : ''}
        ${lots.length ? `<a class="btn-white" href="marche">${icon('gavel', 16)}En vente au marché</a>` : ''}
      </div></div>`;
  };
  const { dialog, draw } = openDialog({
    title: cardTitle(id), body: body(), actions: {
      turn: () => { turned = !turned; draw(body()); dialog.querySelector('[data-act="turn"]').focus(); },
      favorite: () => { toggleFavorite(id); draw(body()); for (const listener of listeners) listener(); },
      recycle: async () => { if (await send({ type: 'recycle', card: id }, 'Doublon recyclé.')) draw(body()); },
      sell: async data => {
        if (await send({ type: 'list', card: id, amount: Number(data.get('amount')) }, 'Carte mise en vente pour une heure.')) draw(body());
      },
    },
  });
}
