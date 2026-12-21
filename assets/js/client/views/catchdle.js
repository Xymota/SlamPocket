// Catchdle: search a card, then compare it with the mystery card.
import { arcadeGames, catchdleAnswer, catchdleCards, catchdleHints } from '../../arcade.js';
import { book } from '../api.js';
import { cardFace, editionOf, starMarks } from '../core.js';
import { coin, esc, icon } from '../markup.js';

const { tries, prizes } = arcadeGames.catchdle;
const most = 60;
const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’"“”]/g, '').toLowerCase();
const cards = catchdleCards(book)
  .map(card => ({ card, edition: editionOf(card.edition) }))
  .sort((a, b) => a.card.subject.localeCompare(b.card.subject, 'fr', { ignorePunctuation: true }) || a.edition.year - b.edition.year)
  .map(({ card, edition }) => ({ card, edition, text: fold(`${card.subject} ${edition.name} ${edition.year} ${card.series}`) }));
const line = ({ number, edition }) => `${editionOf(edition).name}, n° ${esc(number)}`;

let query = '';
/** Every word must be found. A short number is the number of a card. */
export function searchCards(moves) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return cards.filter(({ card, text }) => !moves.includes(card.id) && words.every(word => (/^\d{1,3}$/.test(word) ? card.number === word : text.includes(word)))).map(({ card }) => card);
}

function results(moves) {
  if (!query.trim()) return '';
  const found = searchCards(moves);
  if (!found.length) return '<p class="muted">Aucune carte ne correspond. Essaie un nom, une extension ou une année.</p>';
  return `<p class="muted-sm" role="status">${found.length} carte${found.length > 1 ? 's' : ''}${found.length > most ? `, voici les ${most} premières. Ajoute un mot pour préciser.` : ''}</p>
    <ul data-picks>${found.slice(0, most).map(card => `<li><button type="button" data-act="guess" data-id="${esc(card.id)}"><img src="assets/cards/${esc(card.image)}" alt="" loading="lazy">
      <span><b>${esc(card.subject)}</b>${line(card)}</span><span class="pick-end">${esc(card.series)}${starMarks(card)}</span></button></li>`).join('')}</ul>`;
}

/** Keeps the list open and in place while the page is drawn again. */
export function catchdleDrawn() {
  const before = document.querySelector('[data-picks]')?.scrollTop;
  if (before) queueMicrotask(() => { const list = document.querySelector('[data-picks]'); if (list) list.scrollTop = before; });
}
export function setQuery(value, moves) {
  query = value;
  document.getElementById('picks').innerHTML = results(moves);
}
export function clearQuery() {
  query = '';
  const field = document.getElementById('guess');
  if (field) field.value = '';
}

const said = { ok: 'identique', near: 'presque', no: 'différent' };
const mark = { ok: 'check', near: 'equal-approximately' };
function row(guess, answer, fresh) {
  const hints = catchdleHints(guess, answer, book);
  const cell = (name, key, value) => {
    const { state, arrow } = hints[key];
    const way = !arrow ? '' : key === 'edition' ? (arrow > 0 ? ', sortie plus tard' : ', sortie plus tôt') : arrow > 0 ? ', plus haut' : ', plus bas';
    return `<li class="${state}"><small>${name}<i>${state === 'no' ? '' : icon(mark[state], 14, '', 3)}</i></small><b>${value}</b>${arrow ? icon(arrow > 0 ? 'arrow-up' : 'arrow-down', 30, 'way', 3) : ''}<span class="said">${said[state]}${way}</span></li>`;
  };
  return `<li class="try ${fresh ? 'fresh' : ''}"><button type="button" class="try-pic" data-act="zoom" data-id="${esc(guess.id)}" aria-label="Voir la carte ${esc(guess.subject)}"><img src="assets/cards/${esc(guess.image)}" alt=""></button>
    <ul>${cell('Catcheur', 'person', esc(guess.subject))}${cell('Extension', 'edition', esc(editionOf(guess.edition).name))}${cell('Catégorie', 'series', esc(guess.series))}${cell('Étoiles', 'stars', `${guess.stars} ★`)}${cell('Numéro', 'number', esc(guess.number))}</ul></li>`;
}

export function catchdleBoard({ seed, moves }, done) {
  const answer = catchdleAnswer(seed, book);
  const used = moves.length + (done ? 0 : 1);
  const now = prizes.find(([limit]) => used <= limit);
  const range = (index, limit) => (index ? `${prizes[index - 1][0] + 1} à ${limit} essais` : `${limit} essais ou moins`);
  return `<div class="dle"><div class="dle-main">
      ${done ? `<div class="reveal"><div class="answer">${cardFace(answer.id)}</div><p><b>${esc(answer.subject)}</b>${line(answer)}<br>${esc(answer.series)} ${starMarks(answer)}</p></div>`
    : `<form data-form="guess"><p class="dle-top"><label for="guess"><b>Essai ${used}</b> sur ${tries}</label><span>Nom, extension, année ou numéro</span></p>
        <div class="search-box">${icon('search', 18)}<input id="guess" name="guess" type="text" data-keep data-input="guess" autocomplete="off" spellcheck="false" placeholder="Cherche une carte, par exemple « cena 2010 »"></div></form>
        <div id="picks" class="picks">${results(moves)}</div>`}
      ${moves.length ? `<ol class="tries" reversed>${moves.map((id, index) => row(book.byId.get(id), answer, index === moves.length - 1)).reverse().join('')}</ol>` : `<p class="muted">La carte mystère se cache parmi ${cards.length} cartes, de 2008 à 2011. Lance-toi avec n’importe laquelle.</p>`}
    </div>
    <aside class="dle-side"><section><h2>Récompense</h2><ul class="dle-prizes">${prizes.map((prize, index) => `<li ${prize === now ? 'class="on"' : ''}>${range(index, prize[0])}<b>${coin(16)}${prize[1]}</b></li>`).join('')}</ul></section>
      <section><h2>Les indices</h2><ul class="dle-key"><li><i class="ok">${icon('check', 16, '', 3)}</i>Identique à la carte mystère.</li>
        <li><i class="near">${icon('equal-approximately', 16, '', 3)}</i>Presque : un catcheur en commun, une extension à un an près, une catégorie proche, une étoile d’écart ou un numéro à 10 près.</li>
        <li><i>${icon('arrow-up', 16, '', 3)}</i>La carte mystère a plus d’étoiles, un numéro plus grand, ou elle est sortie plus tard. Vers le bas, c’est l’inverse.</li></ul></section></aside></div>`;
}
