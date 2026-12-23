import { drawBooster, recycleRewards,           } from './catalog.js';
import { cleanCode, codeClaim, codes, testTools } from './codes.js';
import { befriend, friendGains } from './partner.js';
import { addBonus, claimOf, countCards, maxBonus, roadOf, won,           } from './road.js';
import { afterQuest, afterRecharge, afterRecycle, afterRename, countForSecrets } from './secrets.js';

export const energyInterval = 600_000;
export const maxEnergy = 10;
export const maxPacks = 10;
/** Prices of the energy bought in a day, one bonus energy each. They start again with the new day. */
export const energyPrices = [25, 50, 100, 200, 400];
export const quests = [
  { id: 'open', label: 'Ouvrir deux boosters', goal: 2, reward: 20 },
  { id: 'recycle', label: 'Recycler un doublon', goal: 1, reward: 15 },
  { id: 'arcade', label: 'Jouer à un mini-jeu', goal: 1, reward: 15 },
];

                      
                                                                        
                                                                                
                                                                                                                      
                                                       
                                  
              
  
/** Energy that can be spent: the one that recharges, then the bonus won in the arenas. */
export const totalEnergy = (player        ) => player.energy + (player.road?.bonus ?? 0);
/** Energy already bought today, and the price of the next one, undefined once they are all bought. */
export function energyShop(player        ) {
  const bought = player.daily.counts.recharge ?? 0;
  return { bought, price: energyPrices[bought]                       };
}
/** When the daily counters, quests and prices start again. */
export const dayEnd = (player        ) => Date.parse(player.daily.date + 'T00:00:00Z') + 86_400_000;
                                                                                                                                    
                                                                                                                                                 
                                                                                              
                                                                                                                                                                                                          

const day = (now        ) => new Date(now).toISOString().slice(0, 10);
const daily = (now        )                  => ({ date: day(now), counts: {}, claimed: [], played: false });
export const newWorld = ()        => ({ players: {}, auctions: [], trades: [] });
export const newPlayer = (id        , now        )         => ({
  id, name: 'Rookie ' + id.slice(0, 5), coins: 80, energy: maxEnergy, tick: now, cards: {},
  opened: 0, recycled: 0, wins: 0, daily: daily(now),
});
export const uniqueCards = (player        ) => Object.values(player.cards).filter(count => count > 0).length;

const addCard = (player        , card        , units = 1) => {
  player.cards[card] = (player.cards[card] ?? 0) + units;
};

function grantOpenedCards(player        , deck          , packs        , cost        , now        ) {
  if (player.energy === maxEnergy) player.tick = now;
  const recharged = Math.min(cost, player.energy);
  player.energy -= recharged;
  if (cost > recharged) player.road .bonus -= cost - recharged;
  player.opened += packs;
  player.daily.counts.open = (player.daily.counts.open ?? 0) + packs;
  for (const id of deck) addCard(player, id);
}

export function advance(world       , player        , now        ) {
  if (player.daily.date !== day(now)) player.daily = daily(now);
  if (player.energy === maxEnergy) {
    player.tick = now;
  } else {
    const ticks = Math.max(0, Math.floor((now - player.tick) / energyInterval));
    player.energy = Math.min(maxEnergy, player.energy + ticks);
    player.tick = player.energy === maxEnergy ? now : player.tick + ticks * energyInterval;
  }
  for (const auction of world.auctions) {
    if (auction.closed || auction.ends > now) continue;
    const seller = world.players[auction.seller];
    if (auction.bidder) seller.coins += auction.amount;
    addCard(world.players[auction.bidder ?? auction.seller], auction.card);
    auction.closed = true;
  }
}

export function act(world       , player        , command         , now        , book      , random = Math.random, makeId = () => crypto.randomUUID())           {
  advance(world, player, now);
  const count = (id        , units = 1) => { player.daily.counts[id] = (player.daily.counts[id] ?? 0) + units; };
  const version = command.card ?? '';
  const card = book.byId.get(version);
  const amount = command.amount ?? 0;
  // Every player keeps the last copy of a card: only duplicates are recycled, sold or traded.
  const hasDuplicate = (owner        , id        ) => (owner.cards[id] ?? 0) >= 2;
  switch (command.type) {
    case 'open': {
      const edition = book.editions.find(item => item.id === command.edition);
      const packs = command.packs === undefined ? 1 : command.packs;
      if (!edition || !Number.isSafeInteger(packs) || packs < 1 || packs > maxPacks || packs * edition.energyCost > totalEnergy(player)) {
        throw Error('Sélectionne une édition et un nombre de boosters compatible avec ton énergie.');
      }
      const cards = book.byEdition.get(edition.id) ;
      const boosters = Array.from({ length: packs }, () => drawBooster(edition, cards, random));
      const deck = boosters.flat().map(item => item.id);
      grantOpenedCards(player, deck, packs, packs * edition.energyCost, now);
      countCards(player, boosters.flat());
      countForSecrets(player, boosters, now);
      befriend(player, packs * edition.energyCost * friendGains.energy);
      return deck;
    }
    case 'recharge': {
      const { price } = energyShop(player);
      if (price === undefined) throw Error(`Tes ${energyPrices.length} achats du jour sont faits.`);
      if ((player.road?.bonus ?? 0) >= maxBonus) throw Error(`Tu as déjà ${maxBonus} d’énergie bonus, le maximum.`);
      if (player.coins < price) throw Error(`Il faut ${price} pièces.`);
      player.coins -= price;
      addBonus(player, 1);
      count('recharge');
      afterRecharge(player);
      break;
    }
    case 'recycle':
      if (!card || !hasDuplicate(player, version)) throw Error('Un doublon disponible est nécessaire.');
      addCard(player, version, -1);
      player.coins += recycleRewards[card.rarity];
      player.recycled++;
      count('recycle');
      afterRecycle(player, card);
      break;
    case 'claim': {
      const quest = quests.find(item => item.id === command.id);
      if (!quest || (player.daily.counts[quest.id] ?? 0) < quest.goal || player.daily.claimed.includes(quest.id)) throw Error('Récompense indisponible.');
      player.daily.claimed.push(quest.id);
      afterQuest(player);
      befriend(player, friendGains.quest);
      player.coins += quest.reward;
      break;
    }
    case 'rename': {
      const name = typeof command.name === 'string' ? command.name.trim() : '';
      if (!name || name.length > 24) throw Error('Choisis un pseudo de 1 à 24 caractères.');
      player.name = name;
      afterRename(player, name);
      break;
    }
    case 'list':
      if (!card || !hasDuplicate(player, version) || !Number.isSafeInteger(amount) || amount < 1 || amount > 10000) {
        throw Error('Choisis un doublon et un prix de 1 à 10 000 pièces.');
      }
      addCard(player, version, -1);
      world.auctions.push({ id: makeId(), seller: player.id, card: version, ends: now + 3_600_000, amount });
      break;
    case 'bid': {
      const auction = world.auctions.find(item => item.id === command.id);
      if (!auction || auction.closed || auction.seller === player.id) throw Error('Enchère indisponible.');
      const minimum = auction.amount + (auction.bidder ? 1 : 0);
      const credit = auction.bidder === player.id ? auction.amount : 0;
      if (!Number.isSafeInteger(amount) || amount < minimum || amount > player.coins + credit) throw Error('Offre trop basse ou solde insuffisant.');
      if (auction.bidder) world.players[auction.bidder].coins += auction.amount;
      player.coins -= amount;
      auction.amount = amount;
      auction.bidder = player.id;
      break;
    }
    case 'trade': {
      const recipient = Object.values(world.players).find(entry => entry.id === command.recipient);
      const want = command.want ?? '';
      if (!card || !book.byId.has(want) || version === want) throw Error('Choisis deux cartes différentes.');
      if (!recipient || recipient === player) throw Error('Sélectionne un autre joueur.');
      if (!hasDuplicate(player, version) || !hasDuplicate(recipient, want)) throw Error('Chaque joueur doit avoir la carte en double.');
      addCard(player, version, -1);
      world.trades.push({ id: makeId(), sender: player.id, recipient: recipient.id, offer: version, want, status: 'pending' });
      break;
    }
    case 'accept':
    case 'cancel': {
      const trade = world.trades.find(item => item.id === command.id && item.status === 'pending');
      if (!trade) throw Error('Offre indisponible.');
      if (command.type === 'accept') {
        if (trade.recipient !== player.id) throw Error('Offre indisponible.');
        if (!hasDuplicate(player, trade.want) || (world.players[trade.sender].cards[trade.offer] ?? 0) < 1) {
          throw Error('Échange impossible. Chaque joueur doit garder son dernier exemplaire.');
        }
        addCard(player, trade.want, -1);
        addCard(player, trade.offer);
        addCard(world.players[trade.sender], trade.want);
        trade.status = 'accepted';
      } else {
        if (trade.sender !== player.id && trade.recipient !== player.id) throw Error('Offre indisponible.');
        addCard(world.players[trade.sender], trade.offer);
        trade.status = 'cancelled';
      }
      break;
    }
    case 'code': {
      const code = cleanCode(command.id);
      const gift = testTools && Object.hasOwn(codes, code) ? codes[code] : undefined;
      if (!gift) throw Error('Ce code n’existe pas.');
      if (gift.once && won(player, codeClaim(code))) throw Error('Tu as déjà utilisé ce code.');
      // Codes ignore the limit of the bonus energy.
      if (gift.energy) roadOf(player).bonus += gift.energy;
      player.coins += gift.coins ?? 0;
      for (const id of gift.cards ?? []) addCard(player, id);
      if (gift.once) claimOf(player, codeClaim(code));
      return [code];
    }
    case 'reset':
      if (!testTools) throw Error('Action inconnue.');
      reset(world, player, now);
      break;
    default: throw Error('Action inconnue.');
  }
  return [];
}

/** Back to a new game, with the same name. Sales, bids and trades in progress are closed first, without loss for the others. */
function reset(world       , player        , now        ) {
  for (const auction of world.auctions) {
    if (auction.closed) continue;
    if (auction.seller === player.id) {
      if (auction.bidder) world.players[auction.bidder].coins += auction.amount;
      auction.closed = true;
      delete auction.bidder;
    } else if (auction.bidder === player.id) delete auction.bidder;
  }
  for (const trade of world.trades) {
    if (trade.status !== 'pending' || ![trade.sender, trade.recipient].includes(player.id)) continue;
    addCard(world.players[trade.sender], trade.offer);
    trade.status = 'cancelled';
  }
  Object.assign(player, newPlayer(player.id, now), { name: player.name, claims: {}, road: { bonus: 0 } });
}

/** Cards each player owns at least twice, by player. */
export const duplicatesOf = (players                  ) =>
  Object.fromEntries([...players].map(player => [player.id, Object.keys(player.cards).filter(id => player.cards[id] >= 2)]));

export function view(world       , player        ) {
  const players = Object.values(world.players).map(entry => ({
    id: entry.id, name: entry.name, title: entry.road?.title, unique: uniqueCards(entry), opened: entry.opened,
    cards: Object.keys(entry.cards).filter(id => entry.cards[id] > 0),
  })).sort((a, b) => b.unique - a.unique || b.opened - a.opened || a.name.localeCompare(b.name));
  return {
    player, players, auctions: world.auctions.filter(item => !item.closed || item.seller === player.id || item.bidder === player.id),
    trades: world.trades.filter(item => item.sender === player.id || item.recipient === player.id),
    duplicatesByPlayer: duplicatesOf(Object.values(world.players)),
  };
}
                                               
