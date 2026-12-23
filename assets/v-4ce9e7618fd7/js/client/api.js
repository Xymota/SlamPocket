// Talks to the game server. Without a server (static hosting), plays the same rules in this browser.
import { act, advance, newPlayer, newWorld, view } from '../game.js';
import { makeBook, starterStock } from '../catalog.js';
import { actProgress, progressCommands } from '../progress.js';
import { discover } from '../secrets.js';
import { playSparring, sparringId as partner, sparringName } from '../sparring.js';

const storageKey = 'slampocket-local-v3';
const me = 'local-player';
let mode;
let memory;
/** Every edition and card of the game. */
export let book;
export const isLocal = () => mode === 'local';

function localPlay(command) {
  const now = Date.now();
  if (!memory) {
    try { memory = JSON.parse(localStorage.getItem(storageKey)); } catch { /* keep the game in memory */ }
  }
  const world = structuredClone(memory ?? newWorld());
  if (!world.players[me]) {
    world.players[me] = { ...newPlayer(me, now), name: 'Rookie', claims: {} };
    world.players[partner] = {
      ...newPlayer(partner, now), name: sparringName,
      cards: Object.assign({}, ...book.editions.map(edition => starterStock(book.byEdition.get(edition.id), 8, Math.random))),
    };
  }

  function play(id, order) {
    const player = world.players[id];
    advance(world, player, now);
    const result = !order ? []
      : progressCommands.includes(order.type) ? actProgress(player, order, book)
        : act(world, player, order, now, book);
    discover(player, book);
    return { ...view(world, player), result };
  }

  const reply = play(me, command);
  // The partner answers after the command, as it does on the server.
  playSparring(play(partner), book, order => play(partner, order), Math.random);
  memory = world;
  try { localStorage.setItem(storageKey, JSON.stringify(world)); } catch { /* keep the game in memory */ }
  return structuredClone({ ...play(me), result: reply.result });
}

async function serverPlay(command) {
  const response = await fetch('api/game', command ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(command),
  } : { cache: 'no-store' });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    if (response.status < 500) throw new Error('static');
    throw new Error('Le serveur du jeu ne répond pas.');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? 'Action indisponible.');
  return data;
}

export async function connect() {
  // The catalogue of the same version as this module: see build.mjs.
  book = makeBook(await (await fetch(new URL('../../catalog.json', import.meta.url))).json());
  try {
    const data = await serverPlay();
    mode = 'server';
    return data;
  } catch (error) {
    if (error.message !== 'static') throw error;
    mode = 'local';
    return localPlay();
  }
}

export const request = async command => (mode === 'server' ? serverPlay(command) : localPlay(command));
