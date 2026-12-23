import { compareRarity, recycleRewards,           } from './catalog.js';
import { maxEnergy } from './game.js';
                                                                 

// A training partner that plays with the ordinary commands, so a lone player can use the market and trades.
export const sparringId = 'sparring-partner';
export const sparringName = 'Écho du ring (robot)';
const maxLots = 4;

                                                                                                                   

const inPlay = (book      , id        ) => book.byEdition.has(book.byId.get(id) .edition);
const costOf = (book      , id        ) => [...book.editions, ...book.hidden].find(edition => edition.id === book.byId.get(id) .edition) .energyCost;
/** The partner never gives a rarer card, or one from a more expensive edition, than the card it receives. It keeps the cards of the hidden editions. */
export const isFair = (book      , offer        , want        ) =>
  inPlay(book, want) && compareRarity(book.byId.get(offer) , book.byId.get(want) ) >= 0 && costOf(book, offer) >= costOf(book, want);

export function sparringCommands({ player, auctions, trades, duplicatesByPlayer }      , book      , random              )            {
  const value = (id        ) => recycleRewards[book.byId.get(id) .rarity];
  const price = (id        ) => value(id) * costOf(book, id);
  const commands            = trades
    .filter(trade => trade.status === 'pending' && trade.recipient === player.id)
    .map(trade => ({ type: isFair(book, trade.offer, trade.want) ? 'accept' : 'cancel', id: trade.id }));
  // It waits for a full reserve, so that every edition is within reach.
  if (player.energy === maxEnergy) commands.push({ type: 'open', edition: book.editions[Math.floor(random() * book.editions.length)].id, packs: 1 });

  const open = auctions.filter(auction => !auction.closed);
  const listed = new Set(open.filter(auction => auction.seller === player.id).map(auction => auction.card));
  const spare = (duplicatesByPlayer[player.id] ?? []).filter(card => !listed.has(card) && inPlay(book, card));
  for (let lots = listed.size; lots < maxLots && spare.length; lots++) {
    const [card] = spare.splice(Math.floor(random() * spare.length), 1);
    commands.push({ type: 'list', card, amount: price(card) + 1 + Math.floor(random() * (4 + price(card))) });
  }
  let coins = player.coins;
  for (const auction of open) {
    if (auction.seller === player.id || auction.bidder || auction.amount > Math.min(8 + 2 * value(auction.card), coins)) continue;
    coins -= auction.amount;
    commands.push({ type: 'bid', id: auction.id, amount: auction.amount });
  }
  return commands;
}

/** Plays every command. A trade that the rules refuse is declined. */
export function playSparring(view      , book      , play                            , random              ) {
  for (const command of sparringCommands(view, book, random)) {
    try { play(command); } catch {
      if (command.type === 'accept') try { play({ type: 'cancel', id: command.id }); } catch { /* already settled */ }
    }
  }
}
