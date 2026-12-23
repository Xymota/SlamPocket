import { rarities } from '../../catalog.js';
import { helpLine } from '../aide.js';
import { book } from '../api.js';
import { cardFace, cardInfo, isFavorite, owned } from '../core.js';
import { battery, editionBanner, editionPicture, esc, icon, progressBar } from '../markup.js';
import { findSecret } from '../secrets.js';
import { secrets } from '../../secrets.js';

const params = new URLSearchParams(location.search);
const tabs = [['classeurs', 'Classeurs'], ['cartes', 'Mes cartes'], ['manquantes', 'Manquantes'], ['doublons', 'Doublons'], ['superstars', 'Superstars'], ['recherchees', 'Recherchées']];
const step = 120;
let tab = tabs.some(([id]) => id === params.get('vue')) ? params.get('vue') : 'classeurs';
let query = params.get('q') ?? '';
let binder = params.get('edition');
let series = params.get('serie') ?? '';
let edition = '';
let rarity = '';
let sort = 'number';
let shown = step;

const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const plainName = card => card.subject.replace(/^\W+/, '');
const countOwned = cards => cards.filter(card => owned(card.id)).length;
const searchable = new Map(book.cards.map(card => [card.id, fold(`${card.subject} ${card.series} ${card.move ?? ''} ${card.note ?? ''} ${card.stars ? `${card.stars} étoiles` : ''}`)]));

function matches(card, term) {
  if (rarity && card.rarity !== rarity) return false;
  if (!term) return true;
  return searchable.get(card.id).includes(term) || fold(card.number) === term.replace(/^#/, '');
}
function ordered(cards) {
  if (sort === 'name') return [...cards].sort((a, b) => plainName(a).localeCompare(plainName(b), 'fr'));
  if (sort === 'count') return [...cards].sort((a, b) => owned(b.id) - owned(a.id));
  if (sort === 'rarity') return [...cards].sort((a, b) => rarities.indexOf(b.rarity) - rarities.indexOf(a.rarity) || (a.rate ?? 0) - (b.rate ?? 0));
  return cards;
}
const grid = (cards, empty) => (cards.length
  ? `<div class="card-grid">${cards.slice(0, shown).map(({ id }) => `<button type="button" class="card-btn" data-card="${esc(id)}">${cardFace(id, { count: owned(id), missing: !owned(id) })}</button>`).join('')}</div>
    ${cards.length > shown ? `<button type="button" class="btn-white more" data-act="more">Afficher plus (${cards.length - shown} cartes)</button>` : ''}`
  : `<p class="empty">${empty}</p>`);

function setCard(edition) {
  const { id, name, packSize, energyCost } = edition;
  const cards = book.byEdition.get(id);
  const have = countOwned(cards);
  return `<button type="button" class="set-card" data-act="binder" data-id="${esc(id)}"><span class="sc-logo">${editionPicture(edition)}</span>
    <span class="sc-row"><strong>${esc(name)}</strong><code>${have}/${cards.length}</code></span>${progressBar(have, cards.length)}
    <span class="sc-meta"><span>${packSize} cartes par booster</span><span class="pill-cost">${battery(14)}${energyCost}</span></span></button>`;
}

function binders(term, found) {
  const list = book.editions.filter(({ name }) => fold('Slam Attax ' + name).includes(term));
  return `${list.length ? `<div class="set-grid">${list.map(setCard).join('')}</div>` : ''}
    ${term ? `<section class="set-sec"><div class="sec-head"><h2>Cartes</h2><code>${found.length}</code></div>${grid(found, 'Aucune carte ne correspond.')}</section>` : ''}`;
}

function superstars(cards) {
  const list = [...Map.groupBy(cards, card => card.subject)].sort(([a, x], [b, y]) => y.length - x.length || a.localeCompare(b, 'fr'));
  if (!list.length) return '<p class="empty">Aucune superstar ne correspond.</p>';
  return `<div class="star-list">${list.slice(0, shown).map(([name, group]) => `<button type="button" class="star-row" data-act="superstar" data-id="${esc(name)}"><strong>${esc(name)}</strong>${progressBar(countOwned(group), group.length)}<code>${countOwned(group)}/${group.length}</code></button>`).join('')}</div>
    ${list.length > shown ? '<button type="button" class="btn-white more" data-act="more">Afficher plus</button>' : ''}`;
}

function results() {
  const term = fold(query.trim());
  if (tab === 'classeurs') return binders(term, term ? book.cards.filter(card => matches(card, term)) : []);
  const cards = (edition ? book.byEdition.get(edition) : book.cards).filter(card => matches(card, term));
  if (tab === 'superstars') return superstars(cards);
  const [keep, empty] = {
    cartes: [card => owned(card.id), 'Aucune carte ici pour l’instant. <a class="ul-link" href="./">Ouvre un booster</a>'],
    manquantes: [card => !owned(card.id), 'Il ne te manque rien ici. Bravo !'],
    doublons: [card => owned(card.id) > 1, 'Aucun doublon ici pour l’instant.'],
    recherchees: [card => isFavorite(card.id), 'Ouvre une carte et marque-la comme recherchée pour la retrouver ici.'],
  }[tab];
  return grid(ordered(cards.filter(keep)), empty);
}

const option = (id, label, value) => `<option value="${esc(id)}" ${id === value ? 'selected' : ''}>${esc(label)}</option>`;
const raritySelect = () => `<select id="rarity" class="select-box" data-input="rarity" aria-label="Filtrer par rareté">${option('', 'Toutes les raretés', rarity)}${rarities.map(name => option(name, name, rarity)).join('')}</select>`;
const sortSelect = () => `<select id="sort" class="select-box" data-input="sort" aria-label="Trier">${[['number', 'Par numéro'], ['name', 'Par nom'], ['rarity', 'Par rareté'], ['count', 'Par quantité']].map(([id, label]) => option(id, label, sort)).join('')}</select>`;

function openBinder(edition) {
  const { id, packSize, energyCost } = edition;
  const all = book.byEdition.get(id);
  const groups = [...Map.groupBy(all, card => card.series)];
  if (!groups.some(([label]) => label === series)) series = '';
  const cards = ordered(all.filter(card => (!series || card.series === series) && matches(card, '')));
  const have = countOwned(all);
  return `<div class="page-col"><button type="button" class="ul-link back" data-act="back">${icon('arrow-left', 16)}Tous les classeurs</button>
    <h1 class="edition-title">${editionBanner(edition)}</h1><p class="lead">${have}/${all.length} cartes · ${packSize} cartes par booster, ${energyCost} d'énergie</p>
    <div class="binder-bar">${progressBar(have, all.length)}<a class="btn-white" href="?edition=${id}">Ouvrir ce booster ${icon('arrow-right', 16)}</a></div>
    <div class="search-row"><select id="series" class="select-box" data-input="series" aria-label="Filtrer par série">${option('', 'Toutes les séries', series)}${groups.map(([label, group]) => option(label, `${label} (${countOwned(group)}/${group.length})`, series)).join('')}</select>${raritySelect()}${sortSelect()}</div>
    <div class="results">${grid(cards, 'Aucune carte ne correspond.')}</div></div>`;
}

export function render() {
  const open = binder && book.editions.find(({ id }) => id === binder);
  if (open) return openBinder(open);
  const copies = book.cards.reduce((sum, card) => sum + owned(card.id), 0);
  const have = countOwned(book.cards);
  const filters = tab === 'classeurs' ? '' : `<select id="edition" class="select-box" data-input="edition" aria-label="Filtrer par édition">${option('', 'Toutes les éditions', edition)}${book.editions.map(({ id, name }) => option(id, name, edition)).join('')}</select>${raritySelect()}${tab === 'superstars' ? '' : sortSelect()}`;
  return `<div class="page-col"><h1 class="h-page">Collection</h1>
    <p class="lead lead-coll">${have} cartes différentes sur ${book.cards.length.toLocaleString('fr-FR')} · ${copies - have} en double</p>${helpLine('collection')}
    <div class="tab-scroll" data-scroll="tabs"><div class="seg" role="tablist">${tabs.map(([id, label]) => `<button type="button" role="tab" data-act="tab" data-id="${id}" aria-selected="${tab === id}" class="${tab === id ? 'on' : ''}">${label}</button>`).join('')}</div></div>
    <div class="search-row"><label class="search-box">${icon('search', 16)}<input id="search" type="search" data-input="query" value="${esc(query)}" placeholder="Superstar, numéro, série…" aria-label="Rechercher"></label>${filters}</div>
    <div class="results">${results()}</div></div>`;
}

function show(id, draw) {
  binder = id;
  series = rarity = '';
  shown = step;
  history.pushState(null, '', id ? '?edition=' + encodeURIComponent(id) : location.pathname);
  draw();
  scrollTo(0, 0);
}
export const actions = {
  tab(button, draw) { tab = button.dataset.id; rarity = ''; shown = step; draw(); },
  binder: (button, draw) => show(button.dataset.id, draw),
  back: (_, draw) => show(null, draw),
  superstar(button, draw) { tab = 'classeurs'; query = button.dataset.id; shown = step; draw(); },
  more(_, draw) { shown += step; draw(); },
};
export const inputs = {
  query(value, draw) {
    query = value;
    shown = step;
    draw();
    const typed = fold(value).replace(/[^a-z]+/g, ' ').trim();
    if (typed === 'excuse me') findSecret('excuse');
    if (typed === 'santina') findSecret('2009-santina');
    for (const { id, unlock } of secrets) if (unlock?.words?.includes(typed)) findSecret(id, { answer: typed });
  },
  edition(value, draw) { edition = value; shown = step; draw(); },
  series(value, draw) { series = value; shown = step; draw(); },
  rarity(value, draw) { rarity = value; shown = step; draw(); },
  sort(value, draw) { sort = value; draw(); },
};
export function start(draw) {
  addEventListener('popstate', () => {
    const search = new URLSearchParams(location.search);
    binder = search.get('edition');
    series = search.get('serie') ?? '';
    draw();
  });
}
