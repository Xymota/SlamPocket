import { helpLine } from '../aide.js';
import { book, isLocal } from '../api.js';
import { cardFace, cardInfo, cardTitle, editionOf, fullTitle, owned, playerName, send, spare, state } from '../core.js';
import { coin, countdown, esc, icon } from '../markup.js';

let tab = 'lots';
const minimum = auction => auction.amount + (auction.bidder ? 1 : 0);

function lot(auction) {
  const { player } = state.game;
  const mine = auction.seller === player.id;
  const leading = auction.bidder === player.id;
  const price = minimum(auction);
  let action;
  if (auction.closed) action = `<p class="muted">${leading ? 'Gagnée' : auction.bidder ? 'Vendue' : 'Revenue dans ta collection'}</p>`;
  else if (mine) action = `<p class="muted">${auction.bidder ? `Meilleure offre : ${esc(playerName(auction.bidder))}` : 'Aucune offre pour l’instant'}</p>`;
  else {
    action = `${leading ? `<p class="lead-ok">${icon('check', 14, '', 3)}Tu as la meilleure offre</p>` : ''}<form data-form="bid" class="inline-form"><input type="hidden" name="id" value="${auction.id}">
      <label>Ton offre <input id="bid-${auction.id}" data-keep type="number" name="amount" min="${price}" max="10000" value="${price}" required></label><button class="btn-green-sm">Miser</button></form>`;
  }
  return `<article class="lot"><button type="button" class="card-btn" data-card="${esc(auction.card)}">${cardFace(auction.card, { missing: !owned(auction.card) && !mine })}</button>
    <div class="lot-info"><strong>${esc(cardTitle(auction.card))}</strong><span class="muted">${esc(editionOf(cardInfo(auction.card).edition)?.name ?? '')}</span><span class="muted">${mine ? 'Ta vente' : esc(playerName(auction.seller))}${!mine && !owned(auction.card) ? ' · elle te manque' : ''}</span>
      <p class="lot-price">${coin(18)}<b>${auction.amount}</b>${auction.closed ? '' : `<span>${icon('clock', 14)}${countdown(auction.ends)}</span>`}</p>${action}</div></article>`;
}

function sell() {
  const ids = [...book.byId.keys()].filter(id => spare(id) > 0);
  if (!ids.length) return '<p class="empty">Il te faut une carte en double pour vendre.</p>';
  return `<form data-form="sell" class="panel-form card-hard"><label>Carte <select id="sell-card" data-keep name="card" class="select-box">${ids.map(id => `<option value="${esc(id)}">${esc(fullTitle(id))} · ${cardInfo(id).rarity} (${owned(id)} en tout)</option>`).join('')}</select></label>
    <label>Prix de départ <input id="sell-amount" data-keep type="number" name="amount" min="1" max="10000" value="5" required></label><button class="btn-green-sm">${icon('gavel', 16)}Mettre en vente</button>
    <p class="muted">La vente dure une heure. Sans offre, la carte te revient.</p></form>`;
}

export function render() {
  const { player, auctions } = state.game;
  const lots = auctions.filter(auction => !auction.closed && auction.seller !== player.id).sort((a, b) => a.ends - b.ends);
  const mine = auctions.filter(auction => auction.seller === player.id || auction.bidder === player.id).sort((a, b) => Number(Boolean(a.closed)) - Number(Boolean(b.closed)) || b.ends - a.ends).slice(0, 30);
  const lists = { lots: [lots, 'Aucune vente en cours. Les lots arrivent quand un joueur vend un doublon.'], miens: [mine, 'Tu n’as encore rien vendu ni misé.'] };
  const tabs = [['lots', `En vente (${lots.length})`], ['miens', 'Mes ventes et offres'], ['vendre', 'Vendre']];
  return `<div class="page-col"><h1 class="h-page">Marché</h1><p class="lead">Mise sur les cartes qui te manquent, vends tes doublons.</p>${isLocal() ? '<p class="muted">Pour l’instant, tu achètes et tu vends contre le robot d’entraînement.</p>' : ''}${helpLine('marche')}
    <div class="tab-scroll" data-scroll="tabs"><div class="seg" role="tablist">${tabs.map(([id, label]) => `<button type="button" role="tab" data-act="tab" data-id="${id}" class="${tab === id ? 'on' : ''}" aria-selected="${tab === id}">${label}</button>`).join('')}</div></div>
    <div class="results">${tab === 'vendre' ? sell() : lists[tab][0].length ? `<div class="lots">${lists[tab][0].map(lot).join('')}</div>` : `<p class="empty">${lists[tab][1]}</p>`}</div></div>`;
}

export const actions = { tab(button, draw) { tab = button.dataset.id; draw(); } };
export const forms = {
  bid: data => send({ type: 'bid', id: data.get('id'), amount: Number(data.get('amount')) }, 'Offre placée. Tes pièces sont réservées jusqu’à la fin.'),
  async sell(data, form, draw) {
    if (await send({ type: 'list', card: data.get('card'), amount: Number(data.get('amount')) }, 'Carte mise en vente pour une heure.')) { tab = 'miens'; draw(); }
  },
};
