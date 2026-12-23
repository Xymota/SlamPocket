import { drawBooster,                         } from './catalog.js';
import {              } from './champions.js';
import { addBonus, claimOf, councilClaim, councilOpen, currentRoute, roadOf,            } from './road.js';
                                        

// The council of WrestleMania, after the arenas of a road: four opponents in a row, with an energy of their own.
// Each one shows three quests: two are enough, and one card counts for all of them. The cards drawn here never reach the collection.
// The main event of WrestleMania comes next, fought like an arena (src/road.ts).
// Every council starts with the same energy. Its boosters cost a price of their own, set for each road, so that the councils get harder road after road.
export const councilEnergy = 150;
/** Extra energy for the next try, after one, two, then three failures or more. */
export const councilExtras = [10, 15, 20];
/** The price of a booster during each road's council. Set by simulation on 21 December 2026 (tools: see GAME_DESIGN.md) so that a first try wins about 90 % of the time in 2008, down to about 50 % in 2021. */
export const councilPrices                         = { 2008: 3, 2009: 5, 2010: 4, 2011: 3, 2012: 5, 2013: 5, 2014: 6, 2015: 6, 2016: 6, 2017: 6, 2018: 4, 2019: 3, 2020: 2, 2021: 4 };
export const councilReward = 20;
export const councilMaxPacks = 10;
export const councilPass = 2;
/** Energy left at the end for two and three stars. */
export const starSteps = [30, 50];

                                                                                       
export const opponentsOf = (route       )             => route.council.map(({ name, match, quests }) => ({ name, match, pass: councilPass, mission: quests }));

const stateOf = (player        ) => {
  const route = currentRoute(player) ;
  const road = roadOf(player);
  if (road.council?.year !== route.year) road.council = { year: route.year, fails: 0 };
  return road.council;
};
/** The council of the open road, once its arenas are all won. */
export const rumbleOpen = (player        ) => councilOpen(player);
/** The price of a booster during the council of a road. */
export const councilPrice = (route       , _edition          , _book       ) => councilPrices[route.year] ?? 5;
export const councilBudget = (player        ) => {
  const route = currentRoute(player);
  const fails = route && player.road?.council?.year === route.year ? player.road .council .fails : 0;
  return councilEnergy + (fails ? councilExtras[Math.min(fails, councilExtras.length) - 1] : 0);
};
/** Beaten today: the next try is tomorrow. */
export const councilRests = (player        ) => player.road?.council?.year === currentRoute(player)?.year && player.road?.council?.day === player.daily.date;
export const councilRun = (player        ) => (player.road?.council?.year === currentRoute(player)?.year ? player.road?.council?.run : undefined);
export const starsFor = (energy        ) => 1 + starSteps.filter(step => energy >= step).length;

export const passed = ({ mission }          , have          ) => mission.filter((part, index) => have[index] >= part.need).length;

/** Some booster of the road is still affordable. */
const canDraw = (energy        , route       , book      ) => book.editions.some(edition => route.editions.includes(edition.id) && councilPrice(route, edition, book) <= energy);

export const rumbleCommands = ['council-start', 'council-open', 'council-quit'];

export function actRumble(player        , command                                                      , book      , random              )           {
  if (!councilOpen(player)) throw Error('Le Conseil de WrestleMania s’ouvre après toutes les arènes de la route.');
  const route = currentRoute(player) ;
  const opponents = opponentsOf(route);
  const council = stateOf(player);
  if (command.type === 'council-start') {
    if (council.run) throw Error('Ton Conseil est déjà lancé.');
    if (councilRests(player)) throw Error('Tu as perdu aujourd’hui. Reviens demain, avec plus d’énergie.');
    const energy = councilBudget(player);
    council.run = { energy, start: energy, stage: 0, have: opponents[0].mission.map(() => 0) };
    return [];
  }
  const { run } = council;
  if (!run) throw Error('Lance d’abord ton Conseil.');
  const lose = () => {
    council.fails++;
    council.day = player.daily.date;
    delete council.run;
  };
  if (command.type === 'council-quit') { lose(); return ['lost']; }

  const edition                      = book.editions.find(item => item.id === command.edition && route.editions.includes(item.id));
  const packs = Number(command.packs ?? 1);
  if (!edition || !Number.isSafeInteger(packs) || packs < 1 || packs > councilMaxPacks || packs * councilPrice(route, edition, book) > run.energy) {
    throw Error('Choisis un booster de la route et un nombre compatibles avec ton énergie de WrestleMania.');
  }
  const opponent = opponents[run.stage];
  const drawn           = [];
  // The boosters left once the opponent is beaten stay closed, and cost nothing.
  for (let pack = 0; pack < packs && passed(opponent, run.have) < opponent.pass; pack++) {
    run.energy -= councilPrice(route, edition, book);
    const cards = drawBooster(edition, book.byEdition.get(edition.id) , random);
    opponent.mission.forEach((part, index) => { run.have[index] = Math.min(part.need, run.have[index] + cards.filter(part.match).length); });
    drawn.push(...cards.map(card => card.id));
  }
  if (passed(opponent, run.have) >= opponent.pass) {
    if (run.stage === opponents.length - 1) {
      const stars = starsFor(run.energy);
      const road = roadOf(player);
      road.stars = { ...road.stars, [route.year]: Math.max(stars, road.stars?.[route.year] ?? 0) };
      delete council.run;
      claimOf(player, councilClaim(route));
      addBonus(player, councilReward);
      return ['won', String(stars), ...drawn];
    }
    run.stage++;
    run.have = opponents[run.stage].mission.map(() => 0);
    if (canDraw(run.energy, route, book)) return ['next', ...drawn];
  }
  if (canDraw(run.energy, route, book)) return ['open', ...drawn];
  lose();
  return ['lost', ...drawn];
}
