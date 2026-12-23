// What the game has to tell the player, without the page: what waits for them, what they reached, and what they just received.
import { arcadeClaim } from '../arcade.js';
import { quests } from '../game.js';
import { friendLevel, friendSteps, giftEnergy, giftReady, stepClaim, stepsReady } from '../partner.js';
import { chestClaim, chestReward } from '../progress.js';
import { activeMission, badgePrize, currentRoute } from '../road.js';
import { councilReward } from '../rumble.js';
import { secretClaim, secretDone, secretFace, secrets, secretWon } from '../secrets.js';
import { medalLines } from './medals.js';

const coins = count => `${count.toLocaleString('fr-FR')} pièce${count > 1 ? 's' : ''}`;
const plus = ({ coins: money = 0, energy = 0 }) => [money && `+${coins(money)}`, energy && `+${energy} d’énergie bonus`].filter(Boolean).join(' et ');
const goalTitles = { series: 'Série complétée', edition: 'Édition complétée', challenge: 'Défi caché réussi', exploit: 'Exploit réussi' };
const gameNames = { catchdle: 'Catchdle', connexions: 'Connexions', memory: 'Memory', voisins: 'Les Voisins', quiz: 'Quiz du ring' };

/**
 * Everything that waits for the player: { id, icon, title, text, href, claim }.
 * `claim` is the command that takes the reward. `goals` comes from allGoals, `cardTitle` names a card, `boosty` is false when he is off.
 */
export function waiting({ player, players, trades, auctions }, { goals, cardTitle, boosty }) {
  const list = [];
  const add = (id, icon, title, text, href, claim) => list.push({ id, icon, title, text, href, claim });
  const name = id => players.find(entry => entry.id === id)?.name ?? 'Joueur';
  const { date, counts, claimed } = player.daily;
  for (const quest of quests) {
    if ((counts[quest.id] ?? 0) >= quest.goal && !claimed.includes(quest.id)) add(`quest:${quest.id}:${date}`, 'check', 'Quête réussie', `${quest.label} : ${coins(quest.reward)} à récupérer.`, 'objectifs', { type: 'claim', id: quest.id });
  }
  const active = activeMission(player);
  if (active) {
    const { arena, champion, slot, done } = active;
    if (slot === 'champion') {
      if (done) add('badge:' + champion.id, 'trophy', `${champion.name} est battu`, champion.master ? 'Prends la ceinture.' : `Prends le badge ${champion.badge}.`, 'tour');
      else add('champion:' + champion.id, 'swords', 'Nouvel adversaire', `${champion.name} accepte ton défi.`, 'tour');
    } else if (done && arena.quiz !== 'won') add('cards:' + champion.id, 'check', 'Mission de cartes réussie', `Il reste le quiz pour affronter ${champion.name}.`, 'tour');
  }
  for (const secret of secrets) {
    if (!player.road?.secrets?.[secret.id] || secretWon(player, secret)) continue;
    if (secretDone(player, secret)) add(secretClaim(secret), 'sparkles', 'Secret réussi', `Prends le badge ${secretFace(player, secret).badge}.`, 'tour');
    else add('found:' + secret.id, 'sparkles', 'Secret découvert', `${secret.name}.`, 'tour');
  }
  for (const goal of goals) {
    if (!goal.done || goal.claimed) continue;
    if (goal.gift) add('goal:' + goal.id, 'sparkles', goalTitles.exploit, `La Limited Edition ${goal.title} t’attend.`, 'objectifs');
    else add('goal:' + goal.id, goal.kind === 'challenge' ? 'sparkles' : 'layers', goalTitles[goal.kind], `${goal.title} : ${coins(goal.reward)} à récupérer.`, goal.kind === 'challenge' ? 'objectifs?vue=medailles' : 'objectifs', { type: 'goal', id: goal.id });
  }
  for (const trade of trades) {
    if (trade.recipient === player.id && trade.status === 'pending') add('trade:' + trade.id, 'arrow-left-right', 'Proposition d’échange', `${name(trade.sender)} te propose ${cardTitle(trade.offer)} contre ${cardTitle(trade.want)}.`, 'echanges');
    if (trade.sender === player.id && trade.status === 'accepted') add('answer:' + trade.id, 'arrow-left-right', 'Échange accepté', `Tu reçois ${cardTitle(trade.want)}.`, 'echanges');
    if (trade.sender === player.id && trade.status === 'cancelled') add('answer:' + trade.id, 'arrow-left-right', 'Échange annulé', `${cardTitle(trade.offer)} est revenue.`, 'echanges');
  }
  for (const auction of auctions) {
    if (!auction.closed) continue;
    if (auction.bidder === player.id) add('won:' + auction.id, 'gavel', 'Enchère gagnée', `Tu reçois ${cardTitle(auction.card)} pour ${coins(auction.amount)}.`, 'collection');
    else if (auction.seller === player.id && auction.bidder) add('sold:' + auction.id, 'gavel', 'Carte vendue', `${cardTitle(auction.card)} : +${coins(auction.amount)}.`, 'marche');
    else if (auction.seller === player.id) add('sold:' + auction.id, 'gavel', 'Vente terminée', `${cardTitle(auction.card)} n’a pas trouvé preneur : elle est revenue.`, 'marche');
  }
  if (!Object.hasOwn(player.claims, chestClaim(date))) add(chestClaim(date), 'gift', 'Coffre du jour', `${coins(chestReward)} à récupérer.`, 'joueur', { type: 'chest' });
  // Without Boosty on the pages, he keeps quiet too.
  if (boosty) {
    for (const step of stepsReady(player)) add(stepClaim(step), 'heart', `Palier ${step} avec Boosty`, `${friendSteps[step - 1].text}, à récupérer.`, 'partenaire', { type: 'partner-step', id: String(step) });
    if (giftReady(player)) add(`gift:${date}`, 'gift', 'Cadeau de Boosty', `${giftEnergy(player)} d’énergie à récupérer.`, 'partenaire', { type: 'partner-gift' });
  }
  return list;
}

/** What the player reached and has nothing to take for: the medals, and the steps with Boosty that raise the gift of the day. */
export function reached(player, { boosty }) {
  const medals = medalLines(player).flatMap(({ icon, label, steps, reached: count }) => steps.slice(0, count).map(step => (
    { id: `medal:${icon}:${step}`, icon: 'medal', title: 'Médaille gagnée', text: `${label} : ${step.toLocaleString('fr-FR')}.`, href: 'objectifs?vue=medailles' })));
  const friend = friendSteps.slice(0, friendLevel(player)).flatMap(({ gift, need, text }, index) => (boosty && gift && need
    ? [{ id: `level:${index + 1}`, icon: 'heart', title: `Palier ${index + 1} avec Boosty`, text: `${text}.`, href: 'partenaire' }] : []));
  return [...medals, ...friend];
}

/**
 * What a command gave to the player, read from the game before it, or undefined.
 * `shown` is true when the page already shows it in a window of its own.
 */
export function received({ type, id }, before, after, result, { goals, cardTitle }) {
  const { player } = before;
  const news = (icon, title, text, href, shown = false) => ({ icon, title, text, href, shown });
  switch (type) {
    case 'claim': {
      const quest = quests.find(item => item.id === id);
      return news('gift', plus({ coins: quest.reward }), `Quête : ${quest.label.toLowerCase()}.`, 'objectifs');
    }
    case 'goal': {
      const goal = goals.find(item => item.id === id);
      return goal.gift ? news('gift', 'Limited Edition gagnée', cardTitle(goal.gift), 'collection', true) : news('gift', plus({ coins: goal.reward }), `${goalTitles[goal.kind]} : ${goal.title}.`, 'objectifs');
    }
    case 'chest': return news('gift', plus({ coins: chestReward }), 'Coffre du jour ouvert.', 'joueur');
    case 'partner-gift': return news('gift', plus({ energy: giftEnergy(player) }), 'Cadeau de Boosty.', 'partenaire');
    case 'partner-step': {
      const step = friendSteps[id - 1];
      return news('gift', plus(step) || step.text, `Palier ${id} avec Boosty.`, step.back ? 'joueur?vue=dos' : 'partenaire');
    }
    case 'arcade': {
      const claim = arcadeClaim(id, after.player.daily.date);
      const won = (after.player.claims[claim] ?? 0) - (player.claims[claim] ?? 0);
      return won > 0 ? news('gamepad-2', plus({ coins: won }), `${result[0] === 'won' ? 'Mini-jeu gagné' : 'Mini-jeu terminé'} : ${gameNames[id]}.`, 'jeux') : undefined;
    }
    case 'accept': {
      const trade = before.trades.find(item => item.id === id);
      return trade && news('arrow-left-right', 'Échange conclu', `Tu reçois ${cardTitle(trade.offer)}.`, 'collection');
    }
    case 'arena-badge': {
      const { champion } = activeMission(player);
      return news('trophy', champion.master ? 'Ceinture gagnée' : `Badge ${champion.badge}`, `${champion.name} est battu : ${plus({ energy: badgePrize(player, champion) })}.`, 'tour', true);
    }
    case 'secret-claim': {
      const secret = secrets.find(item => item.id === id);
      return news('sparkles', `Badge ${secretFace(after.player, secret).badge}`, `Secret percé : ${secret.name}. ${plus(secret.reward)}`.trim(), 'tour', true);
    }
    case 'council-open':
      return result[0] === 'won' ? news('crown', 'Conseil gagné', `${currentRoute(player).wrestlemania} : ${plus({ energy: councilReward })}.`, 'tour', true) : undefined;
    default: return undefined;
  }
}
