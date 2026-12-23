import { sparringId } from '../../sparring.js';
import { state } from '../core.js';
import { esc, icon } from '../markup.js';

let query = new URLSearchParams(location.search).get('q') ?? '';

export function render() {
  const { players, player } = state.game;
  const term = query.trim().toLowerCase();
  const rows = players.filter(entry => entry.id !== sparringId).map((entry, index) => ({ ...entry, rank: index + 1 })).filter(entry => entry.name.toLowerCase().includes(term));
  return `<div class="page-col"><h1 class="h-page">Classement</h1><p class="lead">Les plus grandes collections, en cartes différentes.</p>
    <div class="search-row"><label class="search-box">${icon('search', 16)}<input id="search" type="search" data-input="query" value="${esc(query)}" placeholder="Chercher un joueur…" aria-label="Chercher un joueur"></label></div>
    ${rows.length ? `<ol class="rows rank">${rows.slice(0, 100).map(entry => `<li class="${entry.id === player.id ? 'me' : ''}"><b>${entry.rank}</b><strong>${esc(entry.name)}${entry.id === player.id ? ' (toi)' : ''}${entry.title ? `<i class="rank-title">${esc(entry.title)}</i>` : ''}</strong><span>${entry.unique} carte${entry.unique > 1 ? 's' : ''}</span><span class="muted">${entry.opened} booster${entry.opened > 1 ? 's' : ''}</span></li>`).join('')}</ol>` : '<p class="empty">Aucun joueur de ce nom.</p>'}</div>`;
}
export const inputs = { query(value, draw) { query = value; draw(); } };
