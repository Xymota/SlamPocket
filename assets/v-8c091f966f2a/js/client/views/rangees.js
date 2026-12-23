// Memory and Les Voisins: two games of cards on a grid, paid by the number of moves.
import { arcadeGames, borders, memoryBoard, memoryState, movesPrize, shareTag, voisinsBoard, voisinsState } from '../../arcade.js';
import { backOf } from '../../profile.js';
import { book } from '../api.js';
import { state } from '../core.js';
import { cardBack, coin, esc, icon } from '../markup.js';

const picture = card => `<img src="assets/cards/${esc(card.image)}" alt="" draggable="false">`;
const recordKey = id => `slampocket-record:${state.game.player.id}:${id}`;
const recordOf = id => Number(localStorage.getItem(recordKey(id))) || 0;
export function keepRecord(id, moves) {
  if (!recordOf(id) || moves < recordOf(id)) localStorage.setItem(recordKey(id), moves);
}

const range = (prizes, index) => {
  const from = index ? prizes[index - 1][0] + 1 : 0;
  const [to] = prizes[index];
  return to === Infinity ? `${from} coups et plus` : !index ? `${to} coups ou moins` : from === to ? `${to} coups` : `${from} à ${to} coups`;
};
/** What this game is worth now, with every step. */
function scores(id, { moves: { length: moves }, left = Infinity }, extra, done) {
  const { prizes } = arcadeGames[id];
  const least = prizes[0][0];
  const now = prizes.find(([most]) => Math.max(moves, least) <= most);
  return `<ul class="scores"><li><small>${extra[0]}</small><b>${extra[1]}</b></li><li><small>Coups</small><b>${moves}</b></li>
      <li><small>${done ? 'Pour ce score' : 'À gagner'}</small><b>${coin(20)}${Math.min(left, movesPrize(id, Math.max(moves, least)))}</b></li><li><small>Ton record</small><b>${recordOf(id) || '–'}</b></li></ul>
    <ol class="steps-prize" aria-label="Pièces selon le nombre de coups">${prizes.map((prize, index) => `<li ${prize === now ? 'class="on"' : ''}>${range(prizes, index)}<b>${coin(14)}${prize[1]}</b></li>`).join('')}</ol>`;
}

// --- Memory ---

let timer;
/** The number of moves when the last card was turned over, for as long as it is shown. */
let turned;
/** Two different cards stay visible for a moment, or until the next move. */
export function hideLater(moves, draw) {
  clearTimeout(timer);
  turned = moves;
  timer = setTimeout(() => { turned = undefined; draw(); }, 1300);
}
export function resetGrids() { clearTimeout(timer); turned = undefined; held = undefined; }

export function memoryView(run, done) {
  const { seed, moves } = run;
  const board = memoryBoard(seed, book);
  const { found, open, missed } = memoryState(board, moves);
  const visible = new Set([...found, ...(open === undefined ? [] : [open]), ...(turned === undefined ? [] : missed)]);
  const back = cardBack(backOf(state.game.player));
  const last = turned === moves.length ? moves.at(-1) : undefined;
  return `${scores('memory', run, ['Paires', `${found.size / 2}<i>/${board.length / 2}</i>`], done)}
    <div class="memory">${board.map((card, index) => {
    const face = visible.has(index);
    const name = face ? `${esc(card.subject)}${found.has(index) ? ', paire trouvée' : ''}` : 'cachée';
    return `<button type="button" id="mem-${index}" data-act="turn" data-id="${index}" class="${found.has(index) ? 'pair' : ''} ${index === last ? 'turned' : ''} ${face && !found.has(index) && missed.includes(index) ? 'miss' : ''}" aria-label="Carte ${index + 1} : ${name}" ${found.has(index) ? 'aria-disabled="true"' : ''}>${face ? picture(card) : back}</button>`;
  }).join('')}</div>
    ${done ? '' : '<p class="muted">Chaque carte retournée compte pour un coup. Retrouve les huit paires.</p>'}`;
}
/** Tells if this card can be turned over now. */
export function canTurn({ seed, moves }, index) {
  const { found, open } = memoryState(memoryBoard(seed, book), moves);
  return !found.has(index) && index !== open;
}

// --- Les Voisins ---

/** The card in the hand, by its place in the list of nine. */
let held;
export const heldCard = () => held;
export function hold(index) { held = held === index ? undefined : index; }
export function drop() { held = undefined; }

export function voisinsView(run, done) {
  const { seed, moves } = run;
  const board = voisinsBoard(seed, book);
  const { cards, tags } = board;
  const { grid, right } = voisinsState(board, moves);
  const lit = held === undefined ? new Set() : new Set(tags[held].map(({ label }) => label));
  const face = index => `${picture(cards[index])}<span class="v-info"><span class="v-tags">${tags[index].map(({ kind, label }) => `<i class="${kind} ${index !== held && lit.has(label) ? 'lit' : ''}">${esc(label)}</i>`).join('')}</span><span class="v-name">${esc(cards[index].subject)}</span></span>`;
  const look = index => (held === undefined ? '' : index === held ? 'held' : shareTag(tags[index], tags[held]) ? 'friend' : 'stranger');
  const links = borders.map(([from, to]) => {
    if (grid[from] === undefined || grid[to] === undefined) return '';
    const good = shareTag(tags[grid[from]], tags[grid[to]]);
    return `<b class="link ${good ? 'ok' : 'bad'} ${to - from === 1 ? 'side' : 'down'}" style="--c:${from % 3};--r:${Math.floor(from / 3)}" title="${good ? 'Un point commun' : 'Aucun point commun'}">${icon(good ? 'check' : 'x', 14, '', 4)}</b>`;
  }).join('');
  const left = cards.map((_, index) => index).filter(index => !grid.includes(index));
  return `${scores('voisins', run, ['Bords réussis', `${right}<i>/${borders.length}</i>`], done)}
    <div class="voisins"><div class="v-grid">${grid.map((index, place) => `<button type="button" id="cell-${place}" data-act="cell" data-id="${place}" data-cell="${place}" ${index === undefined || done ? '' : `draggable="true" data-piece="${index}"`} class="${index === undefined ? 'free' : look(index)}" aria-label="Case ${place + 1}${index === undefined ? ', vide' : ` : ${esc(cards[index].subject)}, ${esc(tags[index].map(({ label }) => label).join(', '))}`}">${index === undefined ? place + 1 : face(index)}</button>`).join('')}${links}</div>
      ${done ? '' : `<div class="v-side"><h2>À ranger (${left.length})</h2><div class="v-tray">${left.map(index => `<button type="button" id="piece-${index}" data-act="piece" data-id="${index}" data-piece="${index}" draggable="true" class="${look(index)}" aria-pressed="${index === held}">${face(index)}</button>`).join('') || '<p class="muted">Toutes les cartes sont posées. Déplace celles qui ont une croix rouge à côté d’elles.</p>'}</div>
        <p class="muted">Glisse une carte dans une case, ou touche la carte puis la case. Deux cartes qui se touchent par un bord doivent avoir une étiquette en commun. Chaque carte posée ou déplacée compte pour un coup.</p></div>`}</div>`;
}
export const cellCard = ({ seed, moves }, place) => voisinsState(voisinsBoard(seed, book), moves).grid[place];
