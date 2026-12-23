import { compareRarity, hasStars, level,                                    } from './catalog.js';
import { clans, personsOf } from './clans.js';
import { quizBank, quizLevels } from './questions.js';
import { generator, shuffle } from './random.js';

// Daily mini-games. The same code builds the puzzle in the browser and replays the moves on the server.
                                                                         

export const arcadeGames = {
  catchdle: { tries: 20, prizes: [[6, 40], [10, 30], [20, 20]] },
  connexions: { mistakes: 4, coins: 25 },
  combo: { tries: 8, size: 4, coins: 15 },
  quiz: { questions: 5, pass: 4, coins: 15 },
  duel: { most: 30, win: 5, coins: 12 },
  // The fewest moves allowed for each prize.
  memory: { pairs: 8, prizes: [[18, 30], [20, 25], [22, 20], [24, 15], [28, 10], [Infinity, 5]] },
  voisins: { prizes: [[9, 25], [11, 20], [14, 15], [Infinity, 10]] },
}         ;
                                                
/** The games of the lobby. L’enchaînement, Ring Flip and Duel de rareté were set aside on 14 December 2026. */
export const openGames                      = ['catchdle', 'connexions', 'quiz', 'memory', 'voisins'];
export const isArcade = (id         )                 => openGames.includes(id            );
export const movesPrize = (id                      , moves        ) => arcadeGames[id].prizes.find(([most]) => moves <= most) [1];
export const arcadeClaim = (id          , day        ) => `arcade:${id}:${day}`;
/** Each paid game of the day has its own puzzle. The first one keeps the seed it had when there was only one. */
export const arcadeSeed = (id          , player        , day        , round = 0) => `${player}:${day}:${id}${round ? ':' + round : ''}`;
/** The most coins a game gives in a day: its best prize. Reaching it in several games is allowed. */
export const arcadeCap = (id          ) => {
  const game = arcadeGames[id];
  return 'prizes' in game ? game.prizes[0][1] : game.coins;
};
export const arcadeCount = (id          ) => `arcade:${id}`;
                                                                                                           
/** Where a player stands today: the coins won, what is left, and the number of paid games already played. */
export function arcadeDay(id          , { claims, daily }        ) {
  const claim = claims?.[arcadeClaim(id, daily.date)];
  const cap = arcadeCap(id);
  const won = claim ?? 0;
  // A claim without a count comes from the days with a single paid game.
  return { won, cap, left: Math.max(0, cap - won), round: daily.counts[arcadeCount(id)] ?? (claim === undefined ? 0 : 1) };
}

// --- Catchdle: find one card ---

// The card games know the categories of 2008 to 2013. The later ones (Legends, Champion (Gold), Titre...) need their own groups first.
const lastGameYear = 2013;
const gameCards = (book      ) => book.editions.filter(({ id, year }) => year <= lastGameYear && hasStars(book.byEdition.get(id) )).flatMap(({ id }) => book.byEdition.get(id) );
const pools = new WeakMap              ();
/** The cards that can be searched: they have a picture and stars. */
export function catchdleCards(book      )                  {
  let pool = pools.get(book);
  if (!pool) pools.set(book, pool = gameCards(book).filter(card => card.image && card.stars));
  return pool;
}
export const catchdleAnswer = (seed        , book      ) => {
  const cards = catchdleCards(book);
  return cards[Math.floor(generator(seed)() * cards.length)];
};
export const catchdlePrize = (tries        ) => arcadeGames.catchdle.prizes.find(([most]) => tries <= most) [1];

/** Categories that are close to each other. */
const families = [['Raw', 'SmackDown', 'ECW', 'NXT', 'Superstar'], ['Finishing Move', 'Signature Move', 'Champion', 'Limited Edition', 'Mattel Flex Force'], ['Légende', 'Hall of Famer'], ['Diva', 'General Manager', 'Manager'], ['Tag Team']];
/** Limited Edition cards come after all the others. */
const numberOf = ({ number }      ) => Number(number.replace(/\D/g, '')) + (/^\d/.test(number) ? 0 : 1000);
/** `arrow` is 1 when the mystery card is higher, or came out later, and -1 when it is lower. */
                                                                  
                                                                                               
export function catchdleHints(guess      , answer      , book      )                {
  const hint = (ok         , near         , gap = 0)       => ({ state: ok ? 'ok' : near ? 'near' : 'no', arrow: ok ? 0 : Math.sign(gap) });
  const year = (card      ) => book.editions.find(({ id }) => id === card.edition) .year;
  const [left, right] = [personsOf(guess.subject), personsOf(answer.subject)];
  const years = year(answer) - year(guess);
  const stars = answer.stars  - guess.stars ;
  const numbers = numberOf(answer) - numberOf(guess);
  return {
    person: hint(left.join() === right.join(), left.some(name => right.includes(name))),
    edition: hint(guess.edition === answer.edition, Math.abs(years) <= 1, years),
    series: hint(guess.series === answer.series, families.some(family => family.includes(guess.series) && family.includes(answer.series))),
    stars: hint(!stars, Math.abs(stars) === 1, stars),
    number: hint(!numbers, Math.abs(numbers) <= 10, numbers),
  };
}

// --- Connexions: sixteen cards, four groups of four ---

                                                      
export const groupKinds                       = { clan: 'Univers du catch', edition: 'Extensions', series: 'Types de cartes', initial: 'Premières lettres' };
/** `cards` belong to the group. `fits` also has the doubtful ones: they never share a board with it. */
                                                                                           
                                                                 
                                                       

const objects = ['Prop', 'Ceinture', 'Type de match', 'Pay Per View'];
const isPerson = ({ series }      ) => !objects.includes(series);
const themes = new WeakMap               ();
/** Every possible group, from the cards that have a picture in the editions already sorted by category. */
export function connexionsThemes(book      )                   {
  let list = themes.get(book);
  if (list) return list;
  const pool = gameCards(book).filter(card => card.image && !card.subject.includes('('));
  const people = pool.filter(isPerson);
  const solo = people.filter(card => card.series !== 'Tag Team' && personsOf(card.subject).length === 1);
  const namesOf = (cards        ) => new Set(cards.flatMap(card => personsOf(card.subject)));
  const women = namesOf(pool.filter(card => card.series === 'Diva'));
  const legends = namesOf(pool.filter(card => ['Légende', 'Hall of Famer'].includes(card.series)));
  const has = (names             ) => (card      ) => isPerson(card) && personsOf(card.subject).some(name => names.has(name));
  const theme = (kind      , label        , cards        , fits                         )        => ({ kind, label, cards, fits: new Set([...cards, ...pool.filter(fits)]) });
  const series = (label        , names          , fits                          = card => names.includes(card.series), from = pool) => theme('series', label, from.filter(card => names.includes(card.series)), fits);
  /** Names in quotes or with an article may be sorted in two ways, so they only count as doubtful. */
  const letters = ({ subject }      ) => (/^["“]|^The /.test(subject) ? [...subject.matchAll(/\p{L}+/gu)].map(([word]) => word[0].toUpperCase()) : [subject[0].toUpperCase()]);

  list = [
    ...clans.map(({ label, short, names, others = [], men }) => {
      const members = new Set(names);
      return { ...theme('clan', label, solo.filter(has(members)), has(new Set([...names, ...others, ...(men ? women : [])]))), short };
    }),
    ...book.editions.map(({ id, name }) => theme('edition', `Extension ${name}`, people.filter(card => card.edition === id), card => card.edition === id)),
    ...[...new Set(solo.flatMap(letters))].sort().map(letter => theme('initial', `Leur nom commence par ${letter}`, solo.filter(card => card.subject[0] === letter), card => letters(card).includes(letter))),
    series('Cartes Finishing Move ou Signature Move', ['Finishing Move', 'Signature Move']),
    // The word "Champion" is printed on these cards since 2009.
    series('Cartes Champion', ['Champion'], undefined, pool.filter(card => card.edition !== '2008-uk')),
    theme('series', 'Des Divas', solo.filter(has(women)), has(women)),
    series('Cartes Légende', ['Légende', 'Hall of Famer'], has(legends)),
    series('Cartes Tag Team', ['Tag Team'], card => isPerson(card) && (card.series === 'Tag Team' || personsOf(card.subject).length > 1)),
    series('Des objets de combat', ['Prop']),
    series('Des ceintures', ['Ceinture'], undefined, pool.filter(card => /Championship$/.test(card.subject))),
    series('Des types de match', ['Type de match']),
    series('Des Pay Per View', ['Pay Per View']),
  ].filter(({ cards }) => new Set(cards.map(card => personsOf(card.subject).join())).size >= 4);
  themes.set(book, list);
  return list;
}

const boards = new WeakMap                          ();
/** Every card fits exactly one of the four groups, so there is only one answer. */
export function connexionsBoard(seed        , book      )        {
  const known = boards.get(book) ?? new Map               ();
  boards.set(book, known);
  let board = known.get(seed);
  if (!board) {
    if (known.size > 20) known.clear();
    known.set(seed, board = buildBoard(seed, connexionsThemes(book)));
  }
  return board;
}
function buildBoard(seed        , all                  )        {
  const random = generator(seed);
  const clans = all.filter(({ kind }) => kind === 'clan');
  let lead = clans[0];
  for (let attempt = 0; attempt < 20000; attempt++) {
    // Keeps the first group for a while, so that the demanding ones come up as often as the others.
    if (attempt % 300 === 0) lead = clans[Math.floor(random() * clans.length)];
    const [first, second] = shuffle(['edition', 'series', 'initial']          , random);
    const kinds         = ['clan', first, random() < 0.5 ? 'clan' : second];
    const chosen          = [lead];
    for (const kind of kinds) {
      const rest = all.filter(theme => theme.kind === kind && !chosen.includes(theme));
      chosen.push(rest[Math.floor(random() * rest.length)]);
    }
    const used = new Set        ();
    const groups = chosen.map(theme => {
      const cards         = [];
      for (const card of shuffle(theme.cards.filter(item => chosen.every(other => other === theme || !other.fits.has(item))), random)) {
        const names = personsOf(card.subject);
        if (cards.length === 4 || names.some(name => used.has(name))) continue;
        names.forEach(name => used.add(name));
        cards.push(card);
      }
      return { kind: theme.kind, label: theme.label, cards };
    });
    if (groups.some(({ cards }) => cards.length < 4)) continue;
    const cards = groups.flatMap(group => group.cards);
    // Another theme with exactly four cards on the board would look like a right answer.
    const misleading = (theme       ) => {
      const four = cards.filter(card => theme.cards.includes(card));
      return four.length === 4 && !groups.some(group => four.every(card => group.cards.includes(card)));
    };
    if (all.some(theme => !chosen.includes(theme) && misleading(theme))) continue;
    return { groups: shuffle(groups, random), cards: shuffle(cards, random) };
  }
  throw new Error('Grille indisponible.');
}
/** The most cards of one group in this answer: three means that only one is wrong. */
export const connexionsClose = (move          , { groups }       ) => Math.max(...groups.map(({ cards }) => cards.filter(card => move.includes(card.id)).length));

// --- L'enchaînement: three moves, then a finishing move, in the right order ---

export const comboMoves = ['Corde à linge', 'Dropkick', 'Suplex', 'DDT', 'Body slam', 'Backbreaker'];
export const comboFinishers = ['RKO', 'Spear', 'Pedigree', 'Tombstone'];
/** The moves allowed at a place of the combination. */
export const comboChoices = (place        ) => (place === arcadeGames.combo.size - 1 ? comboFinishers : comboMoves);

export function comboAnswer(seed        ) {
  const random = generator(seed);
  return Array.from({ length: arcadeGames.combo.size }, (_, place) => comboChoices(place)[Math.floor(random() * comboChoices(place).length)]);
}

export function comboHints(guess          , answer          ) {
  const exact = guess.filter((move, place) => move === answer[place]).length;
  let shared = 0;
  for (const move of new Set(guess)) shared += Math.min(guess.filter(item => item === move).length, answer.filter(item => item === move).length);
  return { exact, misplaced: shared - exact };
}

// --- Quiz du ring: two easy questions, two medium ones, then a hard one ---

export function ringQuiz(seed        ) {
  const random = generator(seed);
  return [2, 2, 1].flatMap((count, index) => shuffle(quizBank[index], random).slice(0, count)
    .map(([question, answer, ...others]) => ({ name: quizLevels[index], question, answer, choices: shuffle([answer, ...others], random) })));
}

// --- Duel de rareté: the longest run without a mistake ---

                                                             
/** Two cards of the same edition, never of the same rarity. With stars, one falls at least twice as often. */
export function duels(seed        , book      )         {
  const random = generator(seed);
  const pick =    (list     ) => list[Math.floor(random() * list.length)];
  const pools = book.editions.map(edition => ({ edition, cards: book.byEdition.get(edition.id) , levels: [...Map.groupBy(book.byEdition.get(edition.id) , level).values()] })).filter(({ levels }) => levels.length > 1);
  return Array.from({ length: arcadeGames.duel.most }, () => {
    const { edition, levels, cards } = pick(pools);
    if (hasStars(cards)) {
      const first = pick(cards);
      const second = pick(cards.filter(card => Math.max(card.rate  / first.rate , first.rate  / card.rate ) >= 2));
      return { edition, cards: [first, second] };
    }
    const [left, right] = shuffle(levels, random);
    return { edition, cards: [pick(left), pick(right)] };
  });
}
export const rarer = ({ cards: [left, right] }      ) => (compareRarity(left, right) > 0 ? left : right);

// --- Memory: eight pairs, one move for each card turned over ---

/** Sixteen places: every card is there twice. */
export function memoryBoard(seed        , book      )         {
  const random = generator(seed);
  const cards         = [];
  const used = new Set        ();
  for (const card of shuffle(catchdleCards(book), random)) {
    const names = personsOf(card.subject);
    if (names.some(name => used.has(name))) continue;
    names.forEach(name => used.add(name));
    if (cards.push(card) === arcadeGames.memory.pairs) break;
  }
  return shuffle([...cards, ...cards], random);
}
/** `open` is the card waiting for its pair, `missed` the last two cards when they are different. */
export function memoryState(board        , moves                    ) {
  const found = new Set        ();
  let open                    ;
  let missed           = [];
  for (const move of moves) {
    if (!Number.isInteger(move) || !board[move          ] || found.has(move          ) || move === open || found.size === board.length) throw Error('Partie invalide.');
    const place = move          ;
    missed = [];
    if (open === undefined) { open = place; continue; }
    if (board[open] === board[place]) found.add(open).add(place);
    else missed = [open, place];
    open = undefined;
  }
  return { found, open, missed, finished: found.size === board.length };
}

// --- Les Voisins: nine cards, two neighbours always share a tag ---

                                                                         
                                                          
const neighbours = new WeakMap                               ();
/** The pairs of places that touch each other in the 3 by 3 grid. */
export const borders                              = Array.from({ length: 9 }, (_, place) => [...(place % 3 < 2 ? [[place, place + 1]] : []), ...(place < 6 ? [[place, place + 3]] : [])]                      ).flat();
export const shareTag = (left       , right       ) => left.some(({ label }) => right.some(tag => tag.label === label));

/** Counts the right grids, and stops after `most`. */
function countGrids(friends             , most        ) {
  let total = 0;
  const grid           = [];
  const used = new Set        ();
  const fill = (place        ) => {
    if (place === 9) { total++; return; }
    for (let card = 0; card < 9 && total < most; card++) {
      if (used.has(card) || (place % 3 && !friends[card][grid[place - 1]]) || (place > 2 && !friends[card][grid[place - 3]])) continue;
      used.add(card);
      grid[place] = card;
      fill(place + 1);
      used.delete(card);
    }
  };
  fill(0);
  return total;
}
/** Only the tags that are shown count, so a board never uses a group with a doubtful card. */
export function voisinsBoard(seed        , book      )             {
  const known = neighbours.get(book) ?? new Map                    ();
  neighbours.set(book, known);
  let board = known.get(seed);
  if (board) return board;
  const random = generator(seed);
  const pool = catchdleCards(book).filter(({ subject, series }) => !['Tag Team', 'Prop'].includes(series) && personsOf(subject).length === 1);
  const groups = connexionsThemes(book).filter(({ kind }) => kind === 'clan');
  const editions = new Map(book.editions.map(({ id, name }) => [id, name.replace(' (UK)', '')]));
  for (let attempt = 0; attempt < 20000 && !board; attempt++) {
    const cards         = [];
    while (cards.length < 9) {
      const card = pool[Math.floor(random() * pool.length)];
      if (!cards.some(other => personsOf(other.subject)[0] === personsOf(card.subject)[0])) cards.push(card);
    }
    const clear = shuffle(groups.filter(({ cards: members, fits }) => cards.every(card => members.includes(card) || !fits.has(card)) && cards.filter(card => members.includes(card)).length > 1), random).slice(0, 4);
    const tags = cards.map(card => [
      { kind: 'edition', label: editions.get(card.edition)  }, { kind: 'series', label: card.series === 'Champion' ? 'Carte Champion' : card.series },
      ...clear.filter(({ cards: members }) => members.includes(card)).map(({ label, short }) => ({ kind: 'clan', label: short ?? label })),
    ]         );
    if (tags.some(list => list.length > 4)) continue;
    // Eight right grids are the same one, turned or mirrored.
    const total = countGrids(tags.map(left => tags.map(right => shareTag(left, right))), 401);
    if (total >= 8 && total <= 400) board = { cards, tags };
  }
  if (!board) throw new Error('Grille indisponible.');
  if (known.size > 20) known.clear();
  known.set(seed, board);
  return board;
}
/** A move puts a card in a place. The card that was there takes the place left free, or goes back to the others. */
export function voisinsState({ tags }            , moves                    ) {
  const grid                         = Array(9).fill(undefined);
  const inGrid = (value         ) => Number.isInteger(value) && (value          ) >= 0 && (value          ) < 9;
  const right = () => borders.filter(([left, other]) => grid[left] !== undefined && grid[other] !== undefined && shareTag(tags[grid[left] ], tags[grid[other] ])).length;
  let finished = false;
  for (const move of moves) {
    if (finished || !Array.isArray(move) || move.length !== 2 || !move.every(inGrid) || grid[move[1]] === move[0]) throw Error('Partie invalide.');
    const [card, place] = move                    ;
    const from = grid.indexOf(card);
    if (from >= 0) grid[from] = grid[place];
    grid[place] = card;
    finished = right() === borders.length;
  }
  return { grid, right: right(), finished };
}

/** Replays a whole game. Throws when a move is impossible. */
export function judge(id          , seed        , moves         , book      )          {
  if (!Array.isArray(moves) || moves.length > 400) throw Error('Partie invalide.');
  let finished = false;
  let won = false;
  let coins = 0;
  const step = (valid         ) => { if (finished || !valid) throw Error('Partie invalide.'); };

  if (id === 'catchdle') {
    const answer = catchdleAnswer(seed, book);
    const known = new Set(catchdleCards(book).map(card => card.id));
    moves.forEach((move, index) => {
      step(known.delete(move));
      won = move === answer.id;
      finished = won || index + 1 === arcadeGames.catchdle.tries;
    });
    if (won) coins = catchdlePrize(moves.length);
  } else if (id === 'connexions') {
    const { groups, cards } = connexionsBoard(seed, book);
    const found = new Set       ();
    let mistakes = 0;
    for (const move of moves) {
      step(Array.isArray(move) && new Set(move).size === 4 && move.length === 4 && move.every(id => cards.some(card => card.id === id)));
      const group = groups.find(item => item.cards.every(card => move.includes(card.id)));
      if (group) { step(!found.has(group)); found.add(group); } else mistakes++;
      won = found.size === 4;
      finished = won || mistakes === arcadeGames.connexions.mistakes;
    }
    if (won) coins = arcadeGames.connexions.coins;
  } else if (id === 'combo') {
    const { tries, size, coins: reward } = arcadeGames.combo;
    const answer = comboAnswer(seed);
    moves.forEach((move, index) => {
      step(Array.isArray(move) && move.length === size && move.every((name, place) => comboChoices(place).includes(name)));
      won = comboHints(move, answer).exact === size;
      finished = won || index + 1 === tries;
    });
    if (won) coins = reward;
  } else if (id === 'quiz') {
    const questions = ringQuiz(seed);
    let right = 0;
    moves.forEach((move, index) => {
      step(questions[index]?.choices.includes(move));
      if (move === questions[index].answer) right++;
      finished = index + 1 === questions.length;
    });
    won = finished && right >= arcadeGames.quiz.pass;
    if (won) coins = arcadeGames.quiz.coins;
  } else if (id === 'memory' || id === 'voisins') {
    ({ finished } = id === 'memory' ? memoryState(memoryBoard(seed, book), moves) : voisinsState(voisinsBoard(seed, book), moves));
    won = finished;
    if (won) coins = movesPrize(id, moves.length);
  } else {
    const rounds = duels(seed, book);
    let streak = 0;
    moves.forEach((move, index) => {
      step(rounds[index].cards.some(card => card.id === move));
      const right = rarer(rounds[index]).id === move;
      if (right) streak++;
      finished = !right || streak === rounds.length;
    });
    won = streak >= arcadeGames.duel.win;
    if (finished) coins = Math.min(streak, arcadeGames.duel.coins);
  }
  return { finished, won, coins };
}
