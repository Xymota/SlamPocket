import { arcadeClaim, arcadeCount, arcadeDay, arcadeSeed, isArcade, judge } from './arcade.js';
import { chromeId, recycleRewards,                      } from './catalog.js';
import { actFlip } from './flip.js';
import { quests,             } from './game.js';
import { cena, champions } from './champions.js';
import { actPartner, befriend, befriendGame, friendGains, partnerCommands } from './partner.js';
import { actRoad, hasBadge, roadCommands } from './road.js';
import { actProfile, profileCommands } from './profile.js';
import { actRumble, rumbleCommands } from './rumble.js';
import { actSecret, afterArcade, afterGoal, afterChest, caseFor, secretCommands } from './secrets.js';

// Rewards that can be claimed once: series, challenges, the daily chest and the daily mini-games.
export const chestReward = 100;
export const chestClaim = (day        ) => `chest:${day}`;

                                           
                    
             
                                                       
                
               
               
                 
                   
              
                  
                   
                                                     
                 
                
  

// The second way to a Limited Edition: one exploit for each, done once. Only the cards of its own edition count.
// Set aside on 21/12/2026 until another way to win them is chosen: no exploit is offered while this stays false.
export const exploitsOpen = false;
const exploits                                                                                                                 = { '2008-uk': [
  { gift: 'LE1', badge: 'batista', title: 'Batista', text: 'Bats Batista et réunis toutes ses cartes de 2008.', match: card => card.subject.includes('Batista') },
  { gift: 'LE2', badge: 'edge', title: 'Matt Hardy', text: 'Bats Edge, son rival, et réunis toutes les cartes des frères Hardy.', match: card => /Hardy/.test(card.subject) },
  { gift: 'LE3', badge: 'edge', title: 'Mr. Kennedy', text: 'Edge lui a pris sa mallette en 2007. Bats-le, puis réunis leurs cartes et la mallette.', match: card => /Kennedy|Edge|Money in the Bank/.test(card.subject) },
  { gift: 'LE4', badge: 'orton', title: 'Randy Orton', text: 'Bats Randy Orton et réunis toutes ses cartes de 2008.', match: card => card.subject.includes('Randy Orton') },
  { gift: 'LE5', badge: 'triple-h', title: 'Triple H', text: 'Bats Triple H et réunis toutes ses cartes de 2008.', match: card => card.subject.includes('Triple H') },
  { gift: 'LE6', badge: 'undertaker', title: 'Undertaker', text: 'Bats Undertaker et réunis toutes ses cartes de 2008.', match: card => card.subject.includes('Undertaker') },
], '2009-evolution': [
  { gift: 'LE1', badge: 'cena', title: 'John Cena', text: 'Bats John Cena, puis réunis toutes ses cartes d’Evolution 2009 et le WWE Championship.', match: card => /John Cena|^WWE Championship$/.test(card.subject) },
  { gift: 'LE2', badge: 'batista', title: 'Batista', text: 'Bats Batista et réunis toutes ses cartes d’Evolution 2009.', match: card => card.subject.includes('Batista') },
  { gift: 'LE3', badge: 'big-show', title: 'Big Show', text: 'Bats Big Show et réunis toutes ses cartes d’Evolution 2009.', match: card => card.subject.includes('Big Show') },
  { gift: 'LE4', badge: 'edge', title: 'Christian', text: 'Bats Edge, puis réunis toutes les cartes de Christian d’Evolution 2009 et l’ECW Championship.', match: card => /^Christian$|^ECW Championship$/.test(card.subject) },
  { gift: 'LE5', badge: 'jericho', title: 'CM Punk', text: 'Bats Chris Jericho, puis réunis toutes les cartes de CM Punk d’Evolution 2009 et la mallette Money in the Bank.', match: card => /CM Punk|Money in the Bank/.test(card.subject) },
  { gift: 'LE6', badge: 'undertaker', title: 'Kane', text: 'Bats Undertaker, puis réunis toutes ses cartes et celles de Kane d’Evolution 2009.', match: card => /^Kane$|Undertaker/.test(card.subject) },
] };

const slug = (text        ) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// Chrome was the first edition: its goals keep the names under which rewards were already claimed.
const seriesGoal = (edition        , series        ) =>
  (edition === chromeId ? 'series:' + (series === 'PPV Booster' ? 'booster' : slug(series)) : `series:${edition}:${slug(series)}`);
const rewardFor = (cards        ) => 10 + cards.reduce((sum, card) => sum + recycleRewards[card.rarity] + 2, 0);

export function goals(book      )         {
  const list         = [];
  for (const edition of book.editions) {
    const all = book.byEdition.get(edition.id) ;
    const groups = Map.groupBy(all, card => card.series);
    for (const [series, cards] of groups) {
      if (cards.length < 2 || groups.size < 2) continue;
      list.push({
        id: seriesGoal(edition.id, series), kind: 'series', title: series, series, edition: edition.id,
        cards: cards.map(card => card.id), need: cards.length, text: 'Réunis toutes les cartes de la série.', reward: rewardFor(cards),
      });
    }
    if (edition.id !== chromeId) list.push({
      id: 'edition:' + edition.id, kind: 'edition', title: edition.name, edition: edition.id, cards: all.map(card => card.id),
      need: all.length, text: 'Réunis toutes les cartes de l’édition.', reward: 500,
    });
  }
  if (exploitsOpen) for (const [edition, entries] of Object.entries(exploits)) for (const { gift, badge, title, text, match } of entries) {
    const all = book.byEdition.get(edition) ?? [];
    const prize = all.find(card => card.number === gift);
    const cards = all.filter(card => card.series !== 'Limited Edition' && match(card)).map(card => card.id);
    if (prize) list.push({ id: 'exploit:' + prize.id, kind: 'exploit', title, text, edition: prize.edition, badge, cards, need: cards.length + 1, reward: 0, gift: prize.id });
  }
  const catalogue = book.byEdition.get(chromeId) ?? [];
  const inSeries = (name        ) => catalogue.filter(card => card.series === name).map(card => card.id);
  const ofSubject = (name        ) => catalogue.filter(card => card.subject === name).map(card => card.id);
  if (!catalogue.length) return list;
  list.push(
    // Keeps the name of the former arena league, under which the reward may already be claimed.
    { id: 'league:champion', kind: 'edition', edition: chromeId, title: book.editions.find(edition => edition.id === chromeId) .name, text: 'Réunis toutes les cartes de l’édition.', need: catalogue.length, reward: 500, cards: catalogue.map(card => card.id) },
    { id: 'secret:viper', kind: 'challenge', title: 'Les quatre peaux de la Vipère', text: 'Une vipère change quatre fois de peau…', need: 4, reward: 30, cards: ofSubject('Randy Orton') },
    { id: 'secret:tribal', kind: 'challenge', title: 'Le Chef de la tribu', text: 'Un chef veut être reconnu quatre fois…', need: 4, reward: 30, cards: ofSubject('Roman Reigns') },
    { id: 'secret:nwo', kind: 'challenge', title: 'Prise de contrôle', text: 'Trois lettres peintes en noir et blanc…', need: 1, reward: 30, cards: inSeries('nWo 4-Life') },
    { id: 'secret:nwo-duo', kind: 'challenge', title: 'Pour la vie', text: 'Elles ne sont que deux, et elles sont rares…', need: 2, reward: 60, cards: inSeries('nWo 4-Life') },
    { id: 'secret:anniversary', kind: 'challenge', title: 'Un quart de siècle', text: 'Quatre légendes soufflent vingt-cinq bougies…', need: 4, reward: 30, cards: inSeries('25th Anniversary') },
    { id: 'secret:packs', kind: 'challenge', title: 'Cinquante sachets', text: 'Le sol du vestiaire est couvert d’emballages…', need: 50, reward: 40, stat: 'opened' },
    { id: 'secret:recycle', kind: 'challenge', title: 'Rien ne se perd', text: 'Dix doublons cherchent une seconde vie…', need: 10, reward: 25, stat: 'recycled' },
    { id: 'secret:wins', kind: 'challenge', title: 'Vainqueur de l’ombre', text: 'Dix victoires loin du ring…', need: 10, reward: 25, stat: 'wins' },
  );
  return list;
}

export function goalProgress(goal      , player        )                                  {
  let total = 0;
  if (goal.cards) total = goal.cards.filter(id => (player.cards[id] ?? 0) > 0).length;
  else if (goal.stat) total = player[goal.stat];
  if (goal.badge && hasBadge(player, [...champions, cena].find(champion => champion.id === goal.badge) )) total++;
  return { have: Math.min(total, goal.need), done: total >= goal.need };
}

// Ring Flip is set aside: its command is not accepted from players for now.
export const progressCommands = ['goal', 'chest', 'arcade', ...roadCommands, ...secretCommands, ...rumbleCommands, ...profileCommands, ...partnerCommands];

export function actProgress(
  player        , command                                                                                                       , book      ,
  random = Math.random,
)           {
  if (command.type === 'flip') return actFlip(player, command.moves);
  if (roadCommands.includes(command.type)) {
    const result = actRoad(player, command, caseFor(player));
    if (command.type === 'arena-badge') befriend(player, friendGains.badge);
    return result;
  }
  if (secretCommands.includes(command.type)) return actSecret(player, command, book);
  if (rumbleCommands.includes(command.type)) return actRumble(player, command, book, random);
  if (profileCommands.includes(command.type)) return actProfile(player, command, book);
  if (partnerCommands.includes(command.type)) return actPartner(player, command);
  const claims = player.claims ??= {};
  const grant = (id        , coins        ) => { claims[id] = coins; player.coins += coins; };
  if (command.type === 'goal') {
    const goal = goals(book).find(item => item.id === command.id);
    if (!goal || Object.hasOwn(claims, goal.id) || !goalProgress(goal, player).done) throw Error('Récompense indisponible.');
    grant(goal.id, goal.reward);
    afterGoal(player);
    if (!goal.gift) return [];
    player.cards[goal.gift] = (player.cards[goal.gift] ?? 0) + 1;
    return [goal.gift];
  }
  if (command.type === 'chest') {
    const id = chestClaim(player.daily.date);
    if (Object.hasOwn(claims, id)) throw Error('Le coffre du jour est déjà ouvert. Reviens demain.');
    grant(id, chestReward);
    const before = (days        ) => new Date(Date.parse(player.daily.date) - days * 86_400_000).toISOString().slice(0, 10);
    afterChest(player, [1, 2].every(days => Object.hasOwn(claims, chestClaim(before(days)))));
    return [];
  }
  if (!isArcade(command.id)) throw Error('Jeu indisponible.');
  const { won, left, round } = arcadeDay(command.id, player);
  if (!left) throw Error('Tu as déjà gagné toutes les pièces du jour à ce jeu.');
  const seed = arcadeSeed(command.id, player.id, player.daily.date, round);
  const verdict = judge(command.id, seed, command.moves, book);
  if (!verdict.finished) throw Error('La partie n’est pas terminée, ou le jour a changé.');
  // The claim holds the total of the day, which never goes over the cap.
  const coins = Math.min(left, verdict.coins);
  claims[arcadeClaim(command.id, player.daily.date)] = won + coins;
  player.coins += coins;
  player.daily.counts[arcadeCount(command.id)] = round + 1;
  player.daily.counts.arcade = (player.daily.counts.arcade ?? 0) + 1;
  afterArcade(player, command.id, command.moves, verdict.won, seed, won > 0);
  if (verdict.won) {
    player.wins++;
    befriendGame(player, command.id);
  }
  return [verdict.won ? 'won' : 'lost'];
}
