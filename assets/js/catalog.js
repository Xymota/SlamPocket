// Rarity levels, from the most common to the rarest, with the rules that depend on them.
export const rarities = ['Commune', 'Peu commune', 'Rare', 'Épique', 'Légendaire', 'Secrète']         ;
                                             
                                                   

// Recycling a whole 2021 booster must pay less than the energy it costs, or coins become endless.
export const recycleRewards                         = {
  Commune: 1, 'Peu commune': 2, Rare: 4, 'Épique': 10, 'Légendaire': 30, 'Secrète': 100,
};
/** Every slot is common, except the last two. Expensive boosters have a better last card. */
export const boosterRules = {
  common: { Commune: 100 }        ,
  guaranteed: { 'Peu commune': 80, Rare: 17, 'Épique': 3 }        ,
  lucky: { Commune: 50, 'Peu commune': 25, Rare: 18, 'Épique': 5.5, 'Légendaire': 1.3, 'Secrète': 0.2 }        ,
  premium: { Rare: 75, 'Épique': 20, 'Légendaire': 4.5, 'Secrète': 0.5 }        ,
};

                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      
                    
                                                                                                                                             
                                   
                
                                                                        
                 
                                                                                                         
                                                                                                    
                                                                                         
                
  
/** `withheld` cards can be owned, but they are out of the boosters, the binders and the counts. Every card of a `hidden` edition is withheld. */
                                                                                                      
/** `cards` and `byEdition` only have the cards in play. `byId` also knows the withheld ones. */
                                                                                                     

export const chromeId = 'chrome-2021-uk';

export function makeBook({ editions, cards, withheld = [], hidden = [] }           )       {
  const byEdition = new Map                (editions.map(edition => [edition.id, []]));
  for (const card of cards) byEdition.get(card.edition) .push(card);
  for (const edition of editions) {
    const all = byEdition.get(edition.id) ;
    if (!hasStars(all)) continue;
    for (const card of all) card.rate = 0;
    for (let slot = 0; slot < edition.packSize; slot++) {
      for (const [card, chance] of slotChances(slot, edition, all)) card.rate  += chance / 100;
    }
  }
  return { editions, cards, withheld, hidden, byId: new Map([...cards, ...withheld].map(card => [card.id, card])), byEdition };
}

export const level = (card      ) => rarities.indexOf(card.rarity);
export const premiumCost = 5;
export function slotOdds(slot        , { packSize, energyCost }         ) {
  if (slot === packSize - 1) return energyCost >= premiumCost ? boosterRules.premium : boosterRules.lucky;
  return slot === packSize - 2 ? boosterRules.guaranteed : boosterRules.common;
}

/** The level really drawn: the next lower one that has cards, or the next higher one when there is none below. */
function available(wanted        , has                            ) {
  for (let index = wanted; index >= 0; index--) if (has(index)) return index;
  for (let index = wanted + 1; index < rarities.length; index++) if (has(index)) return index;
  throw new Error('Cette édition n’a pas assez de cartes.');
}

/** Odds of a slot for an edition, once the empty levels are replaced. */
export function editionOdds(cards        , odds      )                     {
  const present = new Set(cards.map(level));
  const totals = rarities.map(() => 0);
  for (const [rarity, weight] of Object.entries(odds)) totals[available(rarities.indexOf(rarity          ), index => present.has(index))] += weight;
  return rarities.map((rarity, index)                   => [rarity, totals[index]]).filter(([, weight]) => weight > 0);
}

// Editions with stars: maybe one special card, ordinary cards, then a surprise. The category gives the value, the stars split it.
export const ordinaryWeights                         = { Superstar: 10, Raw: 10, SmackDown: 10, ECW: 10, NXT: 10, Diva: 8, 'Tag Team': 6, 'Hall of Famer': 5, Manager: 5, 'Légende': 4,
  WWE: 10, Roster: 10, 'SmackDown Live': 10, 'NXT UK': 10, Cruiserweight: 8, '205 Live': 8, 'NXT Rookie': 8, 'Breakout Stars': 8, Faction: 6, Legends: 4, 'Hall of Fame': 4, WCW: 4,
  'Firefly Fun House': 3, '25th Anniversary': 3, 'Thank You Taker': 3, Icons: 3, 'PPV Booster': 2, 'Boss Booster': 2, 'Bro Booster': 2 };
/** Weight of an ordinary category in an edition, 0 when it is not ordinary there: Hall of Fame is ordinary in 2017, a surprise in 2019. */
export const ordinaryWeight = ({ special, surprise, ordinary }         , series        ) =>
  (special && series in special) || (surprise && series in surprise) ? 0 : ordinary?.[series] ?? ordinaryWeights[series] ?? 0;
/** Inside a category, 1 star falls five times more often than 5 stars or more. Without stars, a card counts as 3 stars. */
const starWeight = ({ stars = 3 }      ) => Math.max(1, 6 - stars);
export const hasStars = (cards        ) => cards.some(card => card.stars);

/** Chance of each card in a slot, out of 100. */
export function slotChances(slot        , edition         , cards        )                   {
  const split = (group        , total        , weight                        )                   => {
    const sum = group.reduce((all, card) => all + weight(card), 0);
    return group.map(card => [card, total * weight(card) / sum]);
  };
  if (!hasStars(cards)) {
    const odds = editionOdds(cards, slotOdds(slot, edition));
    const sum = odds.reduce((all, [, weight]) => all + weight, 0);
    return odds.flatMap(([rarity, weight]) => split(cards.filter(card => card.rarity === rarity), 100 * weight / sum, () => 1));
  }
  const bySeries = (odds                        ) => Object.entries(odds).flatMap(([series, total]) => split(cards.filter(card => card.series === series), total, starWeight));
  if (slot === 0 && edition.special) return bySeries(edition.special);
  const ordinary = (total        ) => split(cards.filter(card => ordinaryWeight(edition, card.series)), total, card => ordinaryWeight(edition, card.series) * starWeight(card));
  if (slot < edition.packSize - 1) return ordinary(100);
  const surprise = edition.surprise ?? {};
  return [...ordinary(100 - Object.values(surprise).reduce((sum, chance) => sum + chance, 0)), ...bySeries(surprise)];
}

/** For each rarity of an edition, the chance to find at least one card of it in a booster, from 0 to 1. */
export function boosterChances(edition         , cards        )                                                      {
  const slots = Array.from({ length: edition.packSize }, (_, slot) => slotChances(slot, edition, cards));
  return rarities.map(rarity => ({
    rarity, count: cards.filter(card => card.rarity === rarity).length,
    chance: 1 - slots.reduce((none, slot) => none * (1 - slot.reduce((sum, [card, chance]) => sum + (card.rarity === rarity ? chance : 0), 0) / 100), 1),
  })).filter(({ count }) => count);
}

/** Positive when the first card is the rarer one. Cards with stars compare their real chance to fall. */
export const compareRarity = (a      , b      ) => (a.rate && b.rate && a.edition === b.edition ? Math.sign(b.rate - a.rate) : level(a) - level(b));
/** Order of the cards in an opened booster, the rarest last: the rarity first, then the real chance to fall. A category with few cards must not pass before a rarer one. */
export const compareReveal = (a      , b      ) => level(a) - level(b) || compareRarity(a, b);

/** Draws one booster of different cards. */
export function drawBooster(edition         , cards        , random              )         {
  if (hasStars(cards)) {
    const pack         = [];
    for (let slot = 0; slot < edition.packSize; slot++) {
      // Without the cards already drawn, each category keeps its chance.
      const chances = slotChances(slot, edition, cards.filter(card => !pack.includes(card)));
      let roll = random() * 100;
      pack.push((chances.find(([, chance]) => (roll -= chance) < 0) ?? chances[0])[0]);
    }
    return pack;
  }
  const pools = rarities.map((_, index) => cards.filter(card => level(card) === index));
  return Array.from({ length: edition.packSize }, (_, slot) => {
    const odds = Object.entries(slotOdds(slot, edition));
    let roll = random() * odds.reduce((sum, [, weight]) => sum + weight, 0);
    const [rarity] = odds.find(([, weight]) => (roll -= weight) < 0) ?? odds[0];
    const pool = pools[available(rarities.indexOf(rarity          ), index => pools[index].length > 0)];
    return pool.splice(Math.floor(random() * pool.length), 1)[0];
  });
}

/** Cards given to the training partner: a few ordinary cards of an edition, three copies each. */
export function starterStock(cards        , count        , random              ) {
  const ordinary = cards.filter(card => level(card) <= 2);
  const stock                         = {};
  for (let index = 0; index < count && ordinary.length; index++) {
    stock[ordinary.splice(Math.floor(random() * ordinary.length), 1)[0].id] = 3;
  }
  return stock;
}
