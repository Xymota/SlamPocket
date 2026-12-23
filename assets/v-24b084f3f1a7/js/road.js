                                          
import { level, slotChances,                                    } from './catalog.js';
import {                                        } from './champions.js';
import { roadData,                                                 } from './road-data.js';
import { generator, shuffle } from './random.js';
                                        
                                            
                                            

// The road to WrestleMania: one road for each edition, opened one after the other.
// Each premium live event of the year is an arena with a quiz, a card mission and the opponent's mission.
// After the arenas, WrestleMania: a council of four opponents (src/rumble.ts), then its main event, fought like an arena, for the belt.
export const maxBonus = 100;
export const badgeEnergy = 5;
/** Energy for the belt of a road. */
export const beltEnergy = 50;
export const rerollPrice = 100;
export const quizLength = 5;
export const quizPass = 3;

/** Whether the opponent's own card may come from any edition (true) or only from the road's editions. */
export const opponentAnyEdition = true;

                                                                                                                                                                       
                                                                                                                                                                                              

/** Only the cards of the road's editions count. */
function partOf({ need, label, note, subjects, rare, opponent }          , editions          , present           = [])       {
  const names = subjects === 'present' ? present : subjects;
  const anyEdition = opponent && opponentAnyEdition;
  return {
    need, label: anyEdition ? `${label} (toutes éditions)` : label, ...(note && { note }),
    match: card => (anyEdition || editions.includes(card.edition)) && (!names || names.includes(card.subject)) && (!rare || level(card) >= rare),
  };
}
function fighterOf(data             , route           , index        , master = false)          {
  const mission = (list              ) => list.map(parts => parts.map(part => partOf(part, route.editions, data.present)));
  const subjects = data.champion[0][0].subjects            ;
  return {
    id: data.id, name: data.name, nickname: data.event, badge: data.badge, icon: data.icon, pass: quizPass,
    cards: mission(data.cards), champion: mission(data.champion), questions: data.questions,
    route: index, event: data.event, match: data.match, ple: data.ple, date: data.date, subjects, editions: route.editions, ...(master && { master }),
  };
}
export const routes          = roadData.map((route, index) => ({
  year: route.year, editions: route.editions, from: route.from, wrestlemania: route.wrestlemania,
  arenas: route.arenas.map(arena => fighterOf(arena, route, index)),
  council: route.council.map(({ name, match, quests }) => ({ name, match, quests: quests.map(part => partOf(part, route.editions)) })),
  master: fighterOf(route.master, route, index, true),
}));

                                        
                    
                                                                        
                
                                                                                                           
                                                                                                                                     
                                                
                    
                                                                       
                                                                                                                              
                     
                                                                             
                  
                                                
                                            
                                                                 
                                          
                                               
                     
                                                                    
                      
                                                  
                
                 
                                              
                    
                                    
                    
                                                      
                                                                                                                                   
                                                      
                                 
                                                                     
                                                                                                    
                                                                                                  
  

export const roadOf = (player        )       => (player.road ??= { bonus: 0 });
export const badgeClaim = (champion                ) => 'badge:' + champion.id;
export const councilClaim = (route       ) => 'council:' + route.year;
export const won = (player        , claim        ) => Object.hasOwn(player.claims ?? {}, claim);
/** Keeps a victory for good. */
export const claimOf = (player        , claim        ) => { (player.claims ??= {})[claim] = 0; };
export const addBonus = (player        , energy        ) => { const road = roadOf(player); road.bonus = Math.max(road.bonus, Math.min(maxBonus, road.bonus + energy)); };
export const hasBadge = (player        , champion                ) => won(player, badgeClaim(champion));
export const councilWon = (player        , route       ) => won(player, councilClaim(route));
/** A road is done once its main event of WrestleMania is won. */
export const routeDone = (player        , route       ) => hasBadge(player, route.master);
/** The open road: the first one not done. Undefined once they are all done. */
export const currentRoute = (player        ) => routes.find(route => !routeDone(player, route));
export const routeOpen = (player        , route       ) => route.year <= (currentRoute(player)?.year ?? Infinity);
export const routeBadges = (player        , route       ) => route.arenas.filter(arena => hasBadge(player, arena)).length;
/** Badges of the first road, the one of the secrets. */
export const badgeCount = (player        ) => routeBadges(player, routes[0]);
export const arenaCount = routes[0].arenas.length;
/** The council of the open road waits for every arena of it. */
export const councilOpen = (player        ) => {
  const route = currentRoute(player);
  return Boolean(route) && routeBadges(player, route ) === route .arenas.length && !councilWon(player, route );
};
/** The opponent to beat on the open road: the next arena, then the main event of WrestleMania after the council. */
export function currentChampion(player        )                      {
  const route = currentRoute(player);
  if (!route) return undefined;
  return route.arenas.find(arena => !hasBadge(player, arena)) ?? (councilWon(player, route) ? route.master : undefined);
}
/** Bonus energy of the next badge. */
export const badgePrize = (_player        , champion         ) => (champion.master ? beltEnergy : badgeEnergy);
export const beltTitle = (route       ) => `Champion de ${route.wrestlemania}`;

/** Each player gets the missions of an arena in their own order, so a change never brings one back. */
export const missionOf = (player        , champion          , slot      , roll        )          =>
  shuffle(champion[slot], generator(`${player.id}:${champion.id}:${slot}`))[roll];
export const missionDone = (mission         , have           = []) => mission.every((part, index) => (have[index] ?? 0) >= part.need);

/** The mission that counts the cards drawn now. An arena entered on a former road is left behind. */
export function activeMission(player        ) {
  const arena = player.road?.arena;
  const champion = currentChampion(player);
  if (!arena || !champion || arena.id !== champion.id) return undefined;
  const slot       = arena.champion ? 'champion' : 'cards';
  const mission = missionOf(player, champion, slot, arena.rolls[slot]);
  const have = arena[slot] ;
  return { arena, champion, slot, mission, have, done: missionDone(mission, have) };
}

/** Cards drawn from boosters count for the mission in progress. */
export function countCards(player        , cards        ) {
  const active = activeMission(player);
  if (!active) return;
  active.mission.forEach((part, index) => {
    const found = cards.filter(part.match).length;
    active.have[index] = Math.min(part.need, active.have[index] + found);
  });
  callChampion(player);
}

/** The opponent accepts the fight once the quiz and the card mission are both won. */
function callChampion(player        ) {
  const active = activeMission(player) ;
  if (active.slot === 'cards' && active.done && active.arena.quiz === 'won') {
    active.arena.champion = missionOf(player, active.champion, 'champion', 0).map(() => 0);
  }
}

/** Five questions about the event, different every day. */
export function championQuiz(player        , champion          ) {
  const random = generator(`${player.id}:${champion.id}:quiz:${player.daily.date}`);
  return shuffle(champion.questions, random).slice(0, quizLength).map(([question, answer, ...others]) => ({
    question, answer, choices: shuffle([answer, ...others], random),
  }));
}

export const roadCommands = ['arena-start', 'arena-quiz', 'arena-reroll', 'arena-case', 'arena-badge'];

export function actRoad(player        , command                                                 , useCase             )           {
  const road = roadOf(player);
  const { date } = player.daily;
  const next = currentChampion(player);
  if (!next) throw Error(currentRoute(player) ? 'Bats d’abord le Conseil de WrestleMania.' : 'Toutes les routes sont terminées.');
  if (command.type === 'arena-start') {
    if (road.arena?.id === next.id) throw Error('Tu es déjà dans cette arène.');
    road.arena = { id: next.id, quiz: 'todo', cards: missionOf(player, next, 'cards', 0).map(() => 0), rolls: { cards: 0, champion: 0 } };
    return [];
  }
  const active = activeMission(player);
  if (!active) throw Error('Entre d’abord dans l’arène.');
  const { arena, champion, slot } = active;

  if (command.type === 'arena-quiz') {
    const answers = command.moves;
    if (arena.quiz === 'won' || arena.quizDay === date) throw Error('Ce quiz n’est pas disponible aujourd’hui.');
    if (!Array.isArray(answers) || answers.length !== quizLength) throw Error('Réponds aux cinq questions.');
    const right = championQuiz(player, champion).filter(({ answer }, index) => answer === answers[index]).length;
    const won = right >= champion.pass;
    arena.quizDay = date;
    if (won) { arena.quiz = 'won'; callChampion(player); }
    return [won ? 'won' : 'lost', String(right)];
  }
  if (command.type === 'arena-reroll') {
    const roll = arena.rolls[slot] + 1;
    if (command.id !== slot || active.done) throw Error('Cette mission ne peut pas changer.');
    if (roll >= champion[slot].length) throw Error('Tu as déjà vu toutes les missions de cette étape.');
    if (road.freeRoll === date) {
      if (player.coins < rerollPrice) throw Error(`Il faut ${rerollPrice} pièces pour changer encore aujourd’hui.`);
      player.coins -= rerollPrice;
    } else road.freeRoll = date;
    arena.rolls[slot] = roll;
    arena[slot] = missionOf(player, champion, slot, roll).map(() => 0);
    return [];
  }
  if (command.type === 'arena-case') {
    if (!useCase || active.done || champion.master) throw Error('La mallette ne peut pas servir ici.');
    useCase();
    arena[slot] = active.mission.map(part => part.need);
    callChampion(player);
    return [];
  }
  if (slot !== 'champion' || !active.done) throw Error('L’adversaire n’est pas encore battu.');
  addBonus(player, badgePrize(player, champion));
  claimOf(player, badgeClaim(champion));
  if (champion.master) road.title = beltTitle(routes[champion.route]);
  delete road.arena;
  return [champion.id];
}

/** Average number of matching cards in one booster. */
function yieldOf(book      , edition         , { match }      ) {
  const cards = book.byEdition.get(edition.id) ;
  if (!cards.some(match)) return 0;
  let total = 0;
  for (let slot = 0; slot < edition.packSize; slot++) {
    for (const [card, chance] of slotChances(slot, edition, cards)) if (match(card)) total += chance / 100;
  }
  return total;
}

/** Whether a booster of this edition can bring a mission closer to its end. */
export const advances = (book      , edition         , mission         , have          ) => mission.some((part, index) => {
  const got = have[index] ?? 0;
  if (got >= part.need) return false;
  if (!part.pack) return yieldOf(book, edition, part) > 0;
  // Cards out of one booster: it must be able to beat the best one so far.
  const useful = Array.from({ length: edition.packSize }, (_, slot) => slotChances(slot, edition, book.byEdition.get(edition.id) )
    .filter(([card, chance]) => chance > 0 && part.match(card)).map(([card]) => card.id)).filter(ids => ids.length);
  return Math.min(useful.length, new Set(useful.flat()).size) > got;
});

/** Average number of boosters before every part is complete, when the cards fall independently. */
function boostersFor(goals                                  ) {
  let total = 0;
  for (let count = 0; count < 5000; count++) {
    let done = 1;
    for (const { need, rate } of goals) {
      const mean = rate * count;
      let term = Math.exp(-mean);
      let missing = 0;
      for (let index = 0; index < need; index++) { missing += term; term *= mean / (index + 1); }
      done *= 1 - missing;
    }
    if (1 - done < 1e-4) break;
    total += 1 - done;
  }
  return Math.max(1, total);
}

                                                                                           

/** The cheapest way to finish a mission: one edition for everything, or one edition for each part. */
export function planMission(mission         , have          , book      )         {
  const left = mission.map((part, index) => ({ part, index, need: part.need - (have[index] ?? 0) })).filter(item => item.need > 0);
  if (!left.length) return [];
  const rates = new Map(book.editions.map(edition => [edition, left.map(({ part }) => yieldOf(book, edition, part))]));
  const cheapest = (items          )       => book.editions
    .filter(edition => items.every(item => rates.get(edition) [item] > 0))
    .map(edition => {
      const boosters = boostersFor(items.map(item => ({ need: left[item].need, rate: rates.get(edition) [item] })));
      return { edition, boosters, energy: boosters * edition.energyCost, parts: items.map(item => left[item].index) };
    })
    .reduce((best, step) => (step.energy < best.energy ? step : best), { edition: book.editions[0], boosters: Infinity, energy: Infinity, parts: [] });
  const all = left.map((_, item) => item);
  const together = cheapest(all);
  const apart = all.map(item => cheapest([item]));
  return together.energy <= apart.reduce((sum, step) => sum + step.energy, 0) ? [together] : apart;
}

/** The card that stands for a wrestler: one of the road's editions with a real picture first, then the rarest. Without editions, from 2008 to 2010. */
export function portraitOf(book      , { name, subjects, editions }                                                            )                   {
  const from = new Set(editions ?? book.editions.filter(edition => edition.year <= 2010).map(edition => edition.id));
  const names = subjects ?? [name];
  return book.cards.filter(card => names.includes(card.subject) && from.has(card.edition))
    .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)) || level(b) - level(a))[0];
}
