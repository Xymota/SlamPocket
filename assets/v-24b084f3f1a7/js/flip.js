import { generator, shuffle } from './random.js';
import { roadOf } from './road.js';
                                        

// Ring Flip: find every 2 and 3 of the grid without turning over a steel chair. The numbers multiply.
export const flipSize = 5;
export const flipDailyCoins = 30;
/** Twos, threes and chairs of each level. */
export const flipLevels = [[3, 1, 6], [1, 3, 7], [2, 3, 8], [3, 3, 8], [4, 3, 9], [3, 4, 10], [4, 4, 10], [5, 5, 10]]         ;

export function flipOf(player        ) {
  const road = roadOf(player);
  const { date } = player.daily;
  if (road.flip?.day === date) return road.flip;
  return { level: 1, best: 0, games: 0, ...road.flip, day: date, coins: 0, won: false };
}

/** 25 cells, 0 is a chair. Each game of a player has its own grid. */
export function flipGrid(player        ) {
  const { level, games } = flipOf(player);
  const [twos, threes, chairs] = flipLevels[level - 1];
  const cells           = Array.from({ length: flipSize * flipSize }, (_, index) =>
    index < chairs ? 0 : index < chairs + twos ? 2 : index < chairs + twos + threes ? 3 : 1);
  return shuffle(cells, generator(`${player.id}:flip:${games}:${level}`));
}

/** Replays a game: the cells turned over, then 'stop' to leave with the gains. */
export function flipVerdict(grid          , moves         ) {
  if (!Array.isArray(moves) || moves.length > grid.length) throw Error('Partie invalide.');
  const seen = new Set        ();
  let score = 1;
  let result                                        ;
  for (const move of moves) {
    if (result) throw Error('Partie invalide.');
    if (move === 'stop' && seen.size) { result = 'stopped'; continue; }
    if (!Number.isInteger(move) || move < 0 || move >= grid.length || seen.has(move)) throw Error('Partie invalide.');
    seen.add(move);
    score *= grid[move];
    if (!grid[move]) result = 'lost';
    else if (grid.every((cell, index) => cell < 2 || seen.has(index))) result = 'won';
  }
  return { result, score };
}

/** The gains grow with the score, but more slowly. A score of 1 is worth nothing. */
export const flipCoins = (score        ) => (score > 1 ? Math.floor(Math.sqrt(score)) : 0);

export function actFlip(player        , moves         )           {
  const { result, score } = flipVerdict(flipGrid(player), moves);
  if (!result) throw Error('La partie n’est pas terminée.');
  const flip = flipOf(player);
  const coins = Math.min(flipDailyCoins - flip.coins, flipCoins(score));
  const won = result === 'won';
  player.coins += coins;
  if (won && !flip.won) player.wins++;
  roadOf(player).flip = {
    ...flip,
    games: flip.games + 1,
    coins: flip.coins + coins,
    won: flip.won || won,
    best: won ? Math.max(flip.best, flip.level) : flip.best,
    level: won ? Math.min(flipLevels.length, flip.level + 1) : result === 'lost' ? Math.max(1, flip.level - 1) : flip.level,
  };
  return [result, String(coins), String(flip.level)];
}
