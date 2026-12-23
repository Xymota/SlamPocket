import {
  arcadeDay, arcadeGames, arcadeSeed, comboAnswer, comboChoices, comboHints, connexionsBoard, connexionsClose, connexionsThemes, duels,
  groupKinds, isArcade, judge, openGames, rarer, ringQuiz,
} from '../../arcade.js';
import { backOf } from '../../profile.js';
import { helpLine } from '../aide.js';
import { book } from '../api.js';
import { cardInfo, openCard, rarityTag, send, state, toast } from '../core.js';
import { cardBack, coin, esc, icon, progressBar, quizSummary } from '../markup.js';
import { findSecret } from '../secrets.js';
import { catchdleBoard, catchdleDrawn, clearQuery, searchCards, setQuery } from './catchdle.js';
import { canTurn, cellCard, drop, heldCard, hideLater, hold, keepRecord, memoryView, resetGrids, voisinsView } from './rangees.js';

const tiles = ['Suplex', 'DDT', 'Dropkick', 'RKO'];
const art = {
  catchdle: `<div class="art art-cartodle"><div class="tiles">${'kykkyykgkyggggg'.split('').map(color => `<i class="t-${color}"></i>`).join('')}</div><div class="myst">?</div></div>`,
  connexions: '<div class="art art-conn"><i class="c-y"></i><i class="c-g"></i><div class="c-grid"><i class="w"></i><i></i><i class="w"></i><i></i><i></i><i></i><i></i><i></i></div></div>',
  combo: `<div class="art art-combo">${tiles.map(name => `<i>${name}</i>`).join('')}</div>`,
  voisins: `<div class="art art-voisins"><i></i><b></b><i></i><b></b><i></i></div>`,
  quiz: `<div class="art art-duels"><i class="d-l">${icon('brain', 34)}</i></div>`,
  duel: `<div class="art art-duels"><i class="d-l">${icon('star', 34)}</i><b class="vs">VS</b><i class="d-r">${icon('crown', 34)}</i></div>`,
};
/** Shows the back the player chose. */
const memoryArt = () => { const back = cardBack(backOf(state.game.player)); return `<div class="art art-memory">${back}<i>${icon('star', 30)}</i>${back}<i>${icon('star', 30)}</i></div>`; };
const games = {
  catchdle: ['Catchdle', 'Une carte mystère à retrouver en vingt essais. Chaque essai te dit ce qui colle.'],
  connexions: ['Connexions', 'Seize cartes, quatre groupes de quatre qui ont un point commun. Quatre erreurs et c’est perdu.'],
  combo: ['L’enchaînement', 'Trois prises, puis la prise de finition. Retrouve le bon ordre en huit essais.'],
  memory: ['Memory', 'Seize cartes cachées, huit paires à retrouver. Moins tu retournes de cartes, plus tu gagnes.'],
  voisins: ['Les Voisins', 'Range neuf cartes dans la grille. Deux voisines doivent toujours avoir un point commun.'],
  quiz: ['Quiz du ring', 'Cinq questions sur toute l’histoire du catch, de plus en plus dures. Il faut quatre bonnes réponses.'],
  duel: ['Duel de rareté', 'Deux cartes d’une même édition : laquelle est la plus rare ? Enchaîne les duels, la première erreur arrête la série.'],
};

let current = new URLSearchParams(location.search).get('jeu');
if (!isArcade(current)) current = undefined;
/** The running game: { seed, moves, left, day, round } for a paid game, { seed, moves } for free play. `left`: the coins still to win today. */
let run;
let picked = [];
let sending = false;

const day = () => state.game.player.daily.date;
const today = id => arcadeDay(id, state.game.player);
/** The server has counted the paid game on screen. */
const recorded = () => today(current).round > run.round;
const saveKey = id => `slampocket-arcade:${state.game.player.id}:${id}`;
const bestKey = () => `slampocket-duel:${state.game.player.id}`;
const bestStreak = () => Number(localStorage.getItem(bestKey())) || 0;
const streakOf = () => {
  const rounds = duels(run.seed, book);
  const end = rounds.findIndex((duel, index) => run.moves[index] !== rarer(duel).id);
  return end < 0 ? rounds.length : end;
};
const streakText = streak => (streak ? `Série de ${streak} bonne${streak > 1 ? 's' : ''} réponse${streak > 1 ? 's' : ''}.` : 'Raté dès le premier duel.');
const verdict = () => judge(current, run.seed, run.moves, book);

function startRun(free) {
  picked = [];
  clearQuery();
  resetGrids();
  const { player } = state.game;
  if (free) { run = { seed: 'free:' + crypto.getRandomValues(new Uint32Array(2)).join(''), moves: [] }; return; }
  const { round, left } = today(current);
  run = { seed: arcadeSeed(current, player.id, day(), round), moves: [], day: day(), round, left };
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey(current)));
    if (saved?.day === run.day && (saved.round ?? 0) === round) { run.moves = saved.moves; verdict(); }
  } catch { run.moves = []; }
}

async function finish() {
  if (['memory', 'voisins'].includes(current) && verdict().finished) keepRecord(current, run.moves.length);
  // A perfect game of Connexions reveals a secret, even when it is played for free.
  if (current === 'connexions' && !run.day && verdict().won && run.moves.length === 4) findSecret('ecw', { answer: run.seed, moves: run.moves });
  if (!run.day || sending || recorded() || !verdict().finished) return;
  sending = true;
  const id = current;
  if (await send({ type: 'arcade', id, moves: run.moves })) localStorage.removeItem(saveKey(id));
  sending = false;
}

function move(value, draw) {
  if (verdict().finished) return;
  run.moves.push(value);
  if (run.day) localStorage.setItem(saveKey(current), JSON.stringify({ day: run.day, round: run.round, moves: run.moves }));
  draw();
  finish();
}

function lobbyCard(id) {
  const [name, text] = games[id];
  const { won, cap, left } = today(id);
  const best = id === 'duel' && bestStreak() ? ` Record : ${bestStreak()}.` : '';
  return `<button type="button" class="game gm-${id}" data-act="game" data-id="${id}">${id === 'memory' ? memoryArt() : art[id]}<span class="g-body"><h2>${name}</h2><span class="g-desc">${text}${best}</span>
    <span class="g-foot"><span class="g-earn">${coin(16)}${won}/${cap} pièces</span><span class="g-cta">${left ? 'Jouer' : 'Partie libre'} ${icon('arrow-right', 16)}</span></span></span></button>`;
}

const tile = card => `<img src="assets/cards/${esc(card.image)}" alt="" draggable="false"><span>${esc(card.subject)}</span>`;
/** Every group the game can use, whatever the grid: this gives nothing away. */
const groupList = Object.entries(Object.groupBy(connexionsThemes(book), theme => theme.kind)).map(([kind, themes]) => {
  const labels = kind === 'initial' ? ['Leur nom commence par la même lettre'] : themes.map(({ label }) => (kind === 'edition' ? label.replace('Extension ', '') : label));
  return `<div><h3>${groupKinds[kind]}</h3><ul>${labels.map(label => `<li>${esc(label)}</li>`).join('')}</ul></div>`;
}).join('');
const groupHelp = `<div class="conn-help"><button type="button" id="conn-help" aria-describedby="conn-kinds" aria-label="Les groupes possibles">?</button><div id="conn-kinds" role="tooltip"><p>Tous les groupes possibles dans le jeu</p>${groupList}</div></div>`;
const boards = {
  catchdle: done => catchdleBoard(run, done),
  memory: done => memoryView(run, done),
  voisins: done => voisinsView(run, done),
  connexions(done) {
    const board = connexionsBoard(run.seed, book);
    const { groups, cards } = board;
    const isFound = group => run.moves.some(ids => group.cards.every(card => ids.includes(card.id)));
    const found = groups.filter(isFound);
    const left = cards.filter(card => !(done ? groups : found).some(group => group.cards.includes(card)));
    const mistakes = run.moves.length - found.length;
    const last = run.moves.at(-1);
    const close = last && connexionsClose(last, board);
    const answer = !last || done ? '' : close === 4 ? `<p class="say ok">${icon('check', 18, '', 3)}Bon groupe !</p>`
      : close === 3 ? `<p class="say near">${icon('equal-approximately', 18, '', 3)}Presque : trois cartes sur quatre vont ensemble.</p>` : `<p class="say bad">${icon('x', 18, '', 3)}Ces quatre cartes ne vont pas ensemble.</p>`;
    return `${groupHelp}
      ${(done ? groups : found).map(group => `<div class="found g${groups.indexOf(group)} ${isFound(group) ? '' : 'missed'}"><b>${esc(group.label)}</b><div>${group.cards.map(card => `<figure>${tile(card)}</figure>`).join('')}</div></div>`).join('')}
      ${left.length ? `<div class="deck">${left.map(card => `<button type="button" data-act="pick" data-id="${esc(card.id)}" aria-pressed="${picked.includes(card.id)}">${tile(card)}</button>`).join('')}</div>` : ''}
      ${answer}${done ? '' : `<div class="game-bar"><span class="lives" role="img" aria-label="Erreurs : ${mistakes} sur ${arcadeGames.connexions.mistakes}">Erreurs ${Array.from({ length: arcadeGames.connexions.mistakes }, (_, index) => `<i ${index < mistakes ? 'class="lost"' : ''}></i>`).join('')}</span>
        <span class="bar-do"><button type="button" class="btn-white" data-act="unpick" ${picked.length ? '' : 'disabled'}>Effacer</button><button type="button" class="btn-green-sm" data-act="group" ${picked.length === 4 ? '' : 'disabled'}>Valider le groupe</button></span></div>`}`;
  },
  combo(done) {
    const answer = comboAnswer(run.seed);
    const { size, tries } = arcadeGames.combo;
    const holds = list => Array.from({ length: size }, (_, place) => (list[place] ? `<i>${esc(list[place])}</i>` : `<i class="hole">${place === size - 1 ? 'Finition' : place + 1}</i>`)).join('');
    const row = guess => {
      const { exact, misplaced } = comboHints(guess, answer);
      return `<div class="combo">${holds(guess)}<span><b class="${exact ? 'ok' : ''}">${exact}</b> bien placée${exact > 1 ? 's' : ''}, <b class="${misplaced ? 'near' : ''}">${misplaced}</b> mal placée${misplaced > 1 ? 's' : ''}</span></div>`;
    };
    return `<div class="combos">${run.moves.map(row).join('')}
        ${done ? `<div class="combo now">${holds(answer)}<span>Le bon enchaînement</span></div>` : `<div class="combo now">${holds(picked)}<span>Essai ${run.moves.length + 1}/${tries}</span></div>`}</div>
      ${done ? '' : `<p class="muted">${picked.length === size ? 'Ton enchaînement est prêt.' : picked.length === size - 1 ? 'Choisis la prise de finition.' : 'Choisis une prise. La même peut revenir deux fois.'}</p>
        ${picked.length === size ? '' : `<div class="holds">${comboChoices(picked.length).map(name => `<button type="button" class="btn-white" data-act="hold" data-id="${esc(name)}">${esc(name)}</button>`).join('')}</div>`}
        <div class="game-bar"><button type="button" class="btn-white" data-act="undo" ${picked.length ? '' : 'disabled'}>${icon('undo-2', 16)}Effacer</button><button type="button" class="btn-green-sm" data-act="combo" ${picked.length === size ? '' : 'disabled'}>Essayer</button></div>`}`;
  },
  quiz(done) {
    const questions = ringQuiz(run.seed);
    if (done) {
      const right = questions.filter(({ answer }, index) => run.moves[index] === answer).length;
      return `<p class="quiz-q">${right} bonne${right > 1 ? 's' : ''} réponse${right > 1 ? 's' : ''} sur ${questions.length}.</p>${quizSummary(questions, run.moves)}`;
    }
    const { name, question, choices } = questions[run.moves.length];
    const before = questions[run.moves.length - 1];
    const right = before && run.moves.at(-1) === before.answer;
    const past = !before ? '' : `<p class="say ${right ? 'ok' : 'bad'}" role="status">${icon(right ? 'check' : 'x', 18, '', 3)}${right ? 'Bonne réponse !' : `La bonne réponse était : ${esc(before.answer)}`}</p>`;
    return `<div class="quiz">${past}<p class="muted">Question ${run.moves.length + 1} sur ${questions.length}</p>${progressBar(run.moves.length, questions.length)}
      <p class="quiz-q"><small class="lv lv-${esc(name)}">${esc(name)}</small>${esc(question)}</p><div class="quiz-choices">${choices.map((choice, index) => `<button type="button" class="btn-white" data-act="answer" data-id="${index}">${esc(choice)}</button>`).join('')}</div></div>`;
  },
  duel(done) {
    const rounds = duels(run.seed, book);
    const picture = card => (card.image ? `<img src="assets/cards/${esc(card.image)}" alt="" draggable="false">` : `<span class="no-pic">${esc(card.number)}</span>`);
    const text = card => `<b>${esc(card.subject)}</b><span>${esc(card.series)}</span>`;
    const last = run.moves.length - 1;
    const past = last < 0 ? '' : `<div class="duel-past"><p class="say ${run.moves[last] === rarer(rounds[last]).id ? 'ok' : 'bad'}">${run.moves[last] === rarer(rounds[last]).id ? `${icon('check', 18, '', 3)}Bien vu.` : `${icon('x', 18, '', 3)}Ce n’était pas la plus rare.`}</p>
      ${rounds[last].cards.map(card => `<p>${esc(card.subject)} ${card.rate ? '' : `(${esc(card.series)})`} ${rarityTag(cardInfo(card.id))}${card.rate ? ` 1 booster sur ${Math.round(1 / card.rate)}` : ''}</p>`).join('')}</div>`;
    if (done) return `${past}<p class="muted">Ton record : ${bestStreak()}.</p>`;
    const { edition, cards } = rounds[run.moves.length];
    return `<div class="game-bar"><span>Série en cours : <b>${run.moves.length}</b></span><span>Record : <b>${Math.max(bestStreak(), run.moves.length)}</b></span></div>
      <p class="quiz-q">${esc(edition.name)} : laquelle est la plus rare ?</p>
      <div class="duel-pair ${cards.some(card => card.image) ? '' : 'no-pics'}">${cards.map(card => `<button type="button" data-act="bet" data-id="${esc(card.id)}">${picture(card)}${text(card)}</button>`).join('')}</div>${past}`;
  },
};

function table() {
  const [name, text] = games[current];
  const { finished, won, coins } = verdict();
  const purse = today(current);
  const prize = run.day && coins ? ` +${recorded() ? Math.min(run.left, coins) : '…'} pièces` : '';
  const status = run.day ? `${coin(16)}<b>${purse.won}/${purse.cap} pièces</b> gagnées aujourd’hui` : 'Partie libre, sans récompense';
  // Coins are left to win: the next game is paid too.
  const next = purse.left ? '<button type="button" class="btn-white" data-act="again">Rejouer</button>' : '<button type="button" class="btn-white" data-act="free">Partie libre</button>';
  const title = current === 'duel' ? streakText(streakOf()) : won ? (['memory', 'voisins'].includes(current) ? `Gagné en ${run.moves.length} coups !` : 'Gagné !') : 'Perdu cette fois.';
  return `<div class="page-col play gm-${current}"><button type="button" class="ul-link back" data-act="lobby">${icon('arrow-left', 16)}Salle de jeux</button>
    <header class="play-head"><h1 class="h-page">${name}</h1><p class="lead">${text}</p></header><p class="muted-sm purse">${status}</p>
    ${finished ? `<div class="result ${won ? 'won' : 'lost'}" role="status"><strong>${title}${prize}</strong>${next}</div>` : ''}
    <div class="board">${boards[current](finished)}</div></div>`;
}

export function render() {
  if (current) {
    // The coins start again at midnight UTC. A paid game already counted from another tab gives way to the next one.
    if (!run || (run.day && (run.day !== day() || (recorded() && !verdict().finished)))) startRun(!today(current).left);
    if (current === 'catchdle') catchdleDrawn();
    return table();
  }
  return `<div class="page-col"><h1 class="h-page">Salle de jeux</h1><p class="lead">Cinq jeux pour gagner des pièces chaque jour.</p>${helpLine('jeux')}
    <div class="games">${openGames.map(lobbyCard).join('')}</div>
    <p class="fine">Rejoue à un jeu jusqu’à gagner toutes ses pièces du jour. Les parties sont ensuite libres, sans pièces. Les compteurs repartent à zéro à minuit, heure UTC.</p></div>`;
}

function go(id, draw) {
  current = id;
  run = undefined;
  history.pushState(null, '', location.pathname + (id ? '?jeu=' + id : ''));
  draw();
  scrollTo(0, 0);
}
function tryCard(id, draw) {
  clearQuery();
  move(id, draw);
  document.getElementById('guess')?.focus({ preventScroll: true });
}
function putCard(card, place, draw) {
  drop();
  if (cellCard(run, place) === card) draw();
  else move([card, place], draw);
}
/** Cards of Les Voisins can be dragged too. */
function startDrag(draw) {
  let card;
  const cellOf = event => (card === undefined ? undefined : event.target.closest?.('[data-cell]'));
  document.addEventListener('dragstart', event => {
    const piece = event.target.closest?.('[data-piece]');
    card = piece && current === 'voisins' ? Number(piece.dataset.piece) : undefined;
    if (card === undefined) return;
    event.dataTransfer.setData('text/plain', '');
    event.dataTransfer.effectAllowed = 'move';
  });
  document.addEventListener('dragover', event => { if (cellOf(event)) event.preventDefault(); });
  document.addEventListener('drop', event => {
    const cell = cellOf(event);
    if (!cell) return;
    event.preventDefault();
    putCard(card, Number(cell.dataset.cell), draw);
  });
  document.addEventListener('dragend', () => { card = undefined; });
}
export const actions = {
  game: ({ dataset: { id } }, draw) => go(id, draw),
  lobby: (_, draw) => go(undefined, draw),
  free(_, draw) { startRun(true); draw(); },
  /** Also sends again a finished game that the server could not count. */
  again(_, draw) { startRun(!today(current).left); draw(); finish(); },
  pick({ dataset: { id } }, draw) {
    if (picked.includes(id)) picked = picked.filter(other => other !== id);
    else if (picked.length < 4) picked.push(id);
    else toast('Un groupe a quatre cartes : retire-en une d’abord.');
    draw();
  },
  unpick(_, draw) { picked = []; draw(); },
  group(_, draw) {
    if (run.moves.some(ids => ids.every(id => picked.includes(id)))) { toast('Tu as déjà essayé ces quatre cartes.', true); return; }
    const ids = picked;
    picked = [];
    move(ids, draw);
  },
  guess({ dataset: { id } }, draw) { tryCard(id, draw); },
  zoom: ({ dataset: { id } }) => openCard(id),
  turn({ dataset: { id } }, draw) {
    if (verdict().finished || !canTurn(run, Number(id))) return;
    hideLater(run.moves.length + 1, () => { if (current === 'memory') draw(); });
    move(Number(id), draw);
  },
  piece({ dataset: { id } }, draw) { hold(Number(id)); draw(); },
  cell({ dataset: { id } }, draw) {
    if (verdict().finished) return;
    const place = Number(id);
    const there = cellCard(run, place);
    if (heldCard() !== undefined && heldCard() !== there) putCard(heldCard(), place, draw);
    else if (there !== undefined) { hold(there); draw(); }
    else toast('Choisis d’abord une carte.');
  },
  hold({ dataset: { id } }, draw) { picked.push(id); draw(); },
  undo(_, draw) { picked.pop(); draw(); },
  combo(_, draw) { const moves = picked; picked = []; move(moves, draw); },
  answer({ dataset: { id } }, draw) {
    const choice = ringQuiz(run.seed)[run.moves.length].choices[id];
    move(choice, draw);
    document.querySelector('.quiz-choices button')?.focus({ preventScroll: true });
  },
  bet({ dataset: { id } }, draw) {
    move(id, draw);
    if (streakOf() > bestStreak()) localStorage.setItem(bestKey(), streakOf());
  },
};
export const inputs = { guess: value => setQuery(value, run.moves) };
export const forms = {
  /** Enter plays the only card of the list, or moves to the list. */
  guess(_, form, draw) {
    const found = searchCards(run.moves);
    if (found.length === 1) tryCard(found[0].id, draw);
    else if (found.length) document.querySelector('[data-picks] button').focus();
  },
};
export function start(draw) {
  startDrag(draw);
  addEventListener('popstate', () => {
    const id = new URLSearchParams(location.search).get('jeu');
    current = isArcade(id) ? id : undefined;
    run = undefined;
    draw();
  });
  // A finished daily game that was not recorded (page closed too early) is sent again.
  if (isArcade(current)) { startRun(!today(current).left); finish(); }
}
