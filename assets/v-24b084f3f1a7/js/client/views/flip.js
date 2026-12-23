// Ring Flip: eight levels, steel chairs, gains that multiply.
import { flipCoins, flipDailyCoins, flipGrid, flipLevels, flipOf, flipSize, flipVerdict } from '../../flip.js';
import { send, state, toast } from '../core.js';
import { chair, coin, icon } from '../markup.js';

const saveKey = () => `slampocket-flip:${state.game.player.id}`;
let key;
let moves = [];
let marks = new Set();
let marking = false;
let sending = false;
/** The last finished game, shown until the next one starts. */
let ended;

const gameKey = () => { const { level, games } = flipOf(state.game.player); return `${games}:${level}`; };
function load() {
  if (key === gameKey()) return;
  key = gameKey();
  moves = [];
  marks = new Set();
  marking = false;
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey()));
    if (saved?.key === key) { flipVerdict(flipGrid(state.game.player), saved.moves); moves = saved.moves; }
  } catch { moves = []; }
}

export const flipStatus = () => {
  const { level, best, coins } = flipOf(state.game.player);
  return { level, best, coins, full: coins >= flipDailyCoins };
};

function board(grid, done) {
  const lines = [...Array(flipSize).keys()];
  const total = cells => `<span class="sum"><b>${cells.reduce((sum, cell) => sum + cell, 0)}</b><i>${chair(16)}${cells.filter(cell => !cell).length}</i></span>`;
  const cell = index => {
    const open = done || moves.includes(index);
    const place = `Ligne ${Math.floor(index / flipSize) + 1}, colonne ${index % flipSize + 1}`;
    const name = open ? ` : ${grid[index] || 'chaise'}` : marks.has(index) ? ' : repère posé' : '';
    const inside = open ? grid[index] || chair(26) : marks.has(index) ? `<span class="flip-mark">${chair(20)}</span>` : '?';
    return `<button type="button" id="cell-${index}" data-act="flipCell" data-id="${index}" class="${open ? `open v${grid[index]}` : ''} ${done && !moves.includes(index) ? 'unseen' : ''}" ${open ? 'disabled' : ''} aria-label="${place}${name}">${inside}</button>`;
  };
  return `<div class="flip-grid">${lines.map(row => lines.map(column => cell(row * flipSize + column)).join('') + total(lines.map(column => grid[row * flipSize + column]))).join('')}${lines.map(column => total(lines.map(row => grid[row * flipSize + column]))).join('')}</div>`;
}

export function renderFlip() {
  if (ended && ended.next !== gameKey()) ended = undefined;
  if (!ended) load();
  const { level, best, coins } = flipOf(state.game.player);
  const grid = ended?.grid ?? flipGrid(state.game.player);
  const shown = ended?.level ?? level;
  const { score } = flipVerdict(grid, ended?.moves ?? moves);
  const [twos, threes, chairs] = flipLevels[shown - 1];
  const left = flipDailyCoins - coins;
  const gain = Math.min(flipCoins(score), left);
  if (ended) moves = ended.moves;
  const texts = {
    won: `Niveau ${shown} réussi !`, lost: 'Coup de chaise !', stopped: 'Tu quittes le ring avec tes gains.',
  };
  const follow = { won: level > shown ? `Tu passes au niveau ${level}.` : 'Tu as atteint le dernier niveau.', lost: level < shown ? `Tu redescends au niveau ${level}.` : 'Tu restes au niveau 1.', stopped: `Tu restes au niveau ${level}.` };
  return `<div class="page-col play gm-flip"><button type="button" class="ul-link back" data-act="lobby">${icon('arrow-left', 16)}Salle de jeux</button>
    <header class="play-head"><h1 class="h-page">Ring Flip</h1><p class="lead">Retourne tous les 2 et les 3 sans prendre une chaise. Chaque nombre multiplie ton score.</p></header>
    <ol class="flip-levels" aria-label="Niveaux">${flipLevels.map((_, index) => `<li class="${index < best ? 'beaten' : ''} ${index + 1 === shown ? 'now' : ''}" ${index + 1 === shown ? 'aria-current="step"' : ''}>${index < best ? icon('check', 14, '', 3) : ''}${index + 1}</li>`).join('')}</ol>
    ${ended ? `<div class="result ${ended.result === 'won' ? 'won' : ended.result === 'lost' ? 'lost' : ''}" role="status"><span><strong>${texts[ended.result]}</strong><br>${ended.coins ? `+${ended.coins} pièces. ` : ''}${follow[ended.result]}</span><button type="button" class="btn-white" data-act="flipNext">Partie suivante</button></div>` : ''}
    <div class="board">
      <p class="muted">Niveau ${shown} : ${twos} « 2 », ${threes} « 3 » et ${chairs} chaises. Chaque bord donne la somme des cases, puis le nombre de chaises.</p>
      ${board(grid, Boolean(ended))}
      ${ended ? '' : `<div class="game-bar"><span class="flip-score">Score <b>${moves.length ? score : 0}</b> ${coin(16)} ${moves.length ? gain : 0}</span>
        <button type="button" class="btn-white" data-act="flipMark" aria-pressed="${marking}">${chair(18)}${marking ? 'Retourner les cases' : 'Poser des repères'}</button>
        <button type="button" class="btn-green-sm" data-act="flipStop" ${gain && moves.length ? '' : 'disabled'}>Partir avec ${moves.length ? gain : 0} pièces</button></div>`}
      <p class="muted">${left ? `Encore ${left} pièces à gagner aujourd’hui. Tu peux jouer autant de parties que tu veux.` : 'Tu as gagné tes 30 pièces du jour. Tes prochaines parties comptent toujours pour les niveaux.'}</p>
    </div></div>`;
}

async function play(move, draw) {
  if (sending || ended) return;
  const { player } = state.game;
  const grid = flipGrid(player);
  const { level } = flipOf(player);
  moves = [...moves, move];
  localStorage.setItem(saveKey(), JSON.stringify({ key, moves }));
  if (!flipVerdict(grid, moves).result) { draw(); return; }
  sending = true;
  const finished = moves;
  const data = await send({ type: 'flip', moves: finished });
  sending = false;
  if (!data) { moves = finished.slice(0, -1); draw(); return; }
  ended = { grid, level, moves: finished, result: data.result[0], coins: Number(data.result[1]), next: gameKey() };
  key = undefined;
  draw();
}

export const flipActions = {
  flipCell({ dataset: { id } }, draw) {
    const index = Number(id);
    if (marking) {
      if (!marks.delete(index)) marks.add(index);
      draw();
    } else if (marks.has(index)) toast('Retire d’abord ton repère pour retourner cette case.');
    else play(index, draw);
  },
  flipMark(_, draw) { marking = !marking; draw(); },
  flipStop: (_, draw) => play('stop', draw),
  flipNext(_, draw) { ended = undefined; draw(); },
};
