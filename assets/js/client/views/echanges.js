import { helpLine } from '../aide.js';
import { book, isLocal } from '../api.js';
import { isFair, sparringId } from '../../sparring.js';
import { cardFace, cardInfo, cardTitle, fullTitle, owned, playerName, send, spare, state } from '../core.js';
import { esc, icon } from '../markup.js';

const params = new URLSearchParams(location.search);
let offer = params.get('offre') ?? '';
let recipient = params.get('joueur') ?? '';
let want = params.get('voulue') ?? '';

// Both players keep their last copy, so only duplicates can be traded.
const offeredBy = player => state.game.duplicatesByPlayer[player.id] ?? [];
let order;
function byOrder(ids) {
  order ??= new Map([...book.byId.keys()].map((id, index) => [id, index]));
  return ids.sort((a, b) => order.get(a) - order.get(b));
}

function form() {
  const mine = byOrder(Object.keys(state.game.player.cards).filter(id => spare(id) > 0));
  const others = state.game.players.filter(player => player.id !== state.game.player.id && offeredBy(player).length);
  if (!mine.length) return '<p class="empty">Il te faut une carte en double pour proposer un échange. <a class="ul-link" href="./">Ouvre un booster</a></p>';
  if (!others.length) return '<p class="empty">Aucun autre joueur n’a de doublon à échanger pour l’instant.</p>';
  if (!others.some(player => player.id === recipient)) recipient = others[0].id;
  if (!mine.includes(offer)) offer = mine[0];
  const wanted = byOrder(offeredBy(others.find(player => player.id === recipient)).filter(id => id !== offer && (recipient !== sparringId || isFair(book, offer, id))))
    .sort((a, b) => Number(owned(a) > 0) - Number(owned(b) > 0));
  if (!wanted.includes(want)) want = wanted[0] ?? '';
  const option = (id, value, label) => `<option value="${esc(id)}" ${id === value ? 'selected' : ''}>${esc(label)}</option>`;
  return `<form data-form="trade" class="trade card-hard"><label class="trade-who">Avec <select id="trade-who" class="select-box" data-input="recipient">${others.map(player => option(player.id, recipient, player.name)).join('')}</select></label>
    <div class="trade-side"><label>Tu donnes <select id="trade-offer" class="select-box" data-input="offer">${mine.map(id => option(id, offer, `${fullTitle(id)} · ${cardInfo(id).rarity} (${owned(id)})`)).join('')}</select></label>${cardFace(offer)}</div>
    <span class="trade-mid">${icon('arrow-left-right', 28)}</span>
    <div class="trade-side"><label>Tu reçois <select id="trade-want" class="select-box" data-input="want">${wanted.map(id => option(id, want, `${fullTitle(id)} · ${cardInfo(id).rarity}${owned(id) ? '' : ' · manquante'}`)).join('') || '<option value="">Aucune carte possible</option>'}</select></label>${want ? cardFace(want, { fresh: !owned(want) }) : ''}</div>
    ${recipient === sparringId ? '<p class="muted trade-note">Le robot ne donne jamais une carte plus rare que la tienne, ou d’une édition plus chère en énergie.</p>' : ''}
    <button class="btn-open" ${want ? '' : 'disabled'}>Proposer l’échange</button></form>`;
}

function row(trade) {
  const incoming = trade.recipient === state.game.player.id;
  const [give, receive] = incoming ? [trade.want, trade.offer] : [trade.offer, trade.want];
  const status = { pending: 'En attente', accepted: 'Accepté', cancelled: 'Annulé' }[trade.status];
  return `<li class="trade-row"><div><strong>${esc(playerName(incoming ? trade.sender : trade.recipient))}</strong><span class="muted">Tu donnes ${esc(cardTitle(give))}, tu reçois ${esc(cardTitle(receive))}</span></div>
    ${trade.status === 'pending' ? `<span class="q-acts">${incoming ? `<button type="button" class="btn-green-sm" data-act="accept" data-id="${trade.id}">Accepter</button>` : ''}<button type="button" class="btn-white" data-act="cancel" data-id="${trade.id}">${incoming ? 'Refuser' : 'Retirer'}</button></span>` : `<span class="muted">${status}</span>`}</li>`;
}

export function render() {
  const trades = [...state.game.trades].reverse();
  const pending = trades.filter(trade => trade.status === 'pending');
  const past = trades.filter(trade => trade.status !== 'pending').slice(0, 20);
  return `<div class="page-col"><h1 class="h-page">Échanges</h1><p class="lead">Un doublon contre un doublon. Chacun garde toujours son dernier exemplaire.</p>${isLocal() ? '<p class="muted">Pour l’instant, tu échanges avec le robot d’entraînement.</p>' : ''}${helpLine('echanges')}
    <div class="results">${form()}</div>
    <section class="obj-sec"><div class="sec-head"><h2>En attente</h2></div>${pending.length ? `<ul class="rows">${pending.map(row).join('')}</ul>` : '<p class="muted">Aucune proposition en attente.</p>'}</section>
    ${past.length ? `<section class="obj-sec"><div class="sec-head"><h2>Historique</h2></div><ul class="rows">${past.map(row).join('')}</ul></section>` : ''}</div>`;
}

export const actions = {
  accept: button => send({ type: 'accept', id: button.dataset.id }, 'Échange conclu.'),
  cancel: button => send({ type: 'cancel', id: button.dataset.id }, 'Proposition annulée.'),
};
export const inputs = {
  recipient(value, draw) { recipient = value; draw(); },
  offer(value, draw) { offer = value; draw(); },
  want(value, draw) { want = value; draw(); },
};
export const forms = { trade: () => send({ type: 'trade', recipient, card: offer, want }, 'Proposition envoyée.') };
