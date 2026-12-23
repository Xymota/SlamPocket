// Boosty, the player's partner: a friendship that grows with what the player does, steps with rewards, and a gift each day.
import { roadOf } from './road.js';
                                        

/** What makes the friendship grow. Opening boosters gives 1 for each energy spent. */
export const friendGains = { energy: 1, game: 15, badge: 25, quest: 10, hug: 1 };
export const hugsPerDay = 5;

                    
               
               
                                                                                                                    
                                                                                
  
/** The steps, in order: the first one is reached from the start. Keep their places, claims use them. */
export const friendSteps         = [
  { need: 0, text: 'Boosty t’accompagne', gift: 1 },
  { need: 150, text: 'Cadeau du jour : 2 d’énergie au lieu de 1', gift: 2 },
  { need: 400, text: 'Le dos de carte « Paquet cadeau »', back: 'cadeau' },
  { need: 700, text: '5 d’énergie', energy: 5 },
  { need: 1100, text: '100 pièces', coins: 100 },
  { need: 1600, text: 'Le dos de carte « Étoile de cirque »', back: 'cirque' },
  { need: 2200, text: '10 d’énergie', energy: 10 },
  { need: 3000, text: 'Cadeau du jour : 3 d’énergie', gift: 3 },
  { need: 4000, text: 'Le dos de carte « Diamants »', back: 'diamants' },
  { need: 5500, text: 'Boosty en or', gold: true },
];

                       
                 
                                    
                
                                                                 
                                                          
                                         
                 
  

const partnerOf = (player        )          => (roadOf(player).partner ??= { points: 0 });
function todayOf(player        ) {
  const partner = partnerOf(player);
  if (partner.today?.date !== player.daily.date) partner.today = { date: player.daily.date, hugs: 0, games: [] };
  return partner.today ;
}

export const friendship = (player        ) => player.road?.partner?.points ?? 0;
/** The step reached, from 1. */
export const friendLevel = (player        ) => friendSteps.filter(({ need }) => friendship(player) >= need).length;
export const stepClaim = (step        ) => `friend:${step}`;
/** Steps with something to take. The gift of the day grows on its own. */
const hasPrize = ({ energy, coins, back, gold }      ) => Boolean(energy || coins || back || gold);
const stepTaken = (player        , step        ) => Object.hasOwn(player.claims ?? {}, stepClaim(step));
export const stepReady = (player        , step        ) => step <= friendLevel(player) && hasPrize(friendSteps[step - 1]) && !stepTaken(player, step);
export const stepsReady = (player        ) => friendSteps.map((_, index) => index + 1).filter(step => stepReady(player, step));
export const giftEnergy = (player        ) => Math.max(...friendSteps.slice(0, friendLevel(player)).map(({ gift }) => gift ?? 0));
export const giftReady = (player        ) => player.road?.partner?.gift !== player.daily.date;
export const hugsLeft = (player        ) => {
  const today = player.road?.partner?.today;
  return hugsPerDay - (today?.date === player.daily.date ? today.hugs : 0);
};
/** The step that gives a back of card, and whether the player took it. */
export const backStep = (id        ) => friendSteps.findIndex(({ back }) => back === id) + 1;
export const hasBack = (player        , id        ) => { const step = backStep(id); return !step || stepTaken(player, step); };
const goldStep = friendSteps.findIndex(({ gold }) => gold) + 1;
export const hasGold = (player        ) => stepTaken(player, goldStep);
export const isGold = (player        ) => hasGold(player) && Boolean(player.road?.partner?.gold);

export const befriend = (player        , points        ) => { partnerOf(player).points += points; };
/** A daily game counts the first time it is won in the day. */
export function befriendGame(player        , game        ) {
  const { games } = todayOf(player);
  if (games.includes(game)) return;
  games.push(game);
  befriend(player, friendGains.game);
}

export const partnerCommands = ['partner-gift', 'partner-hug', 'partner-step', 'partner-gold'];

export function actPartner(player        , command                                )           {
  // These few energies go over the limit of the bonus energy, as the codes do: a gift is never lost.
  if (command.type === 'partner-gift') {
    if (!giftReady(player)) throw Error('Le cadeau du jour est déjà pris. Reviens demain.');
    partnerOf(player).gift = player.daily.date;
    roadOf(player).bonus += giftEnergy(player);
    return [];
  }
  if (command.type === 'partner-hug') {
    if (!hugsLeft(player)) throw Error(`Boosty a eu ses ${hugsPerDay} câlins du jour.`);
    todayOf(player).hugs++;
    befriend(player, friendGains.hug);
    return [];
  }
  if (command.type === 'partner-gold') {
    if (!hasGold(player)) throw Error('Boosty en or n’est pas encore gagné.');
    partnerOf(player).gold = !isGold(player);
    return [];
  }
  const step = Number(command.id);
  if (!Number.isInteger(step) || !friendSteps[step - 1] || !stepReady(player, step)) throw Error('Récompense indisponible.');
  const { energy = 0, coins = 0, gold } = friendSteps[step - 1];
  roadOf(player).bonus += energy;
  player.coins += coins;
  (player.claims ??= {})[stepClaim(step)] = coins;
  if (gold) partnerOf(player).gold = true;
  return [];
}
