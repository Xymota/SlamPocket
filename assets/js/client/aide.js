// The explanations for the player. The amounts come from the rules, so they cannot drift apart.
import { arcadeCap, openGames } from '../arcade.js';
import { rarities, recycleRewards } from '../catalog.js';
import { dayEnd, energyInterval, energyPrices, maxEnergy, quests } from '../game.js';
import { chestReward } from '../progress.js';
import { badgeEnergy, beltEnergy, maxBonus, quizLength, quizPass, rerollPrice } from '../road.js';
import { councilEnergy, councilReward } from '../rumble.js';
import { openDialog, state } from './core.js';

export const number = value => value.toLocaleString('fr-FR');
export const hour = time => new Date(time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const reset = () => hour(dayEnd(state.game.player));
const minutes = energyInterval / 60_000;
const questCoins = quests.reduce((sum, quest) => sum + quest.reward, 0);
const gameCoins = openGames.reduce((sum, id) => sum + arcadeCap(id), 0);

const part = (title, lines) => `<section class="help"><h3>${title}</h3><ul>${lines.map(line => `<li>${line}</li>`).join('')}</ul></section>`;

export const energyHelp = () => part('L’énergie', [
  `Elle ouvre les boosters. Ta réserve va jusqu’à <b>${maxEnergy}</b> et gagne <b>1 toutes les ${minutes} minutes</b>, gratuitement, même quand le site est fermé.`,
  'Réserve pleine, la recharge s’arrête : ouvre un booster pour la relancer.',
  `L’<b>énergie bonus</b> s’ajoute à la réserve et sert quand celle-ci est vide. Elle vient des badges, de certains secrets, de tes achats et des cadeaux de Boosty. Au-delà de ${maxBonus}, seuls Boosty et les codes en ajoutent.`,
  `Tu peux en acheter ${energyPrices.length} par jour, de ${energyPrices[0]} à ${number(energyPrices.at(-1))} pièces.`,
]) + part('Les pièces', [
  `Le coffre du jour, sur ton profil : <b>${chestReward}</b>.`,
  `Les quêtes du jour : jusqu’à <b>${questCoins}</b>. Les jeux du jour : jusqu’à <b>${gameCoins}</b>.`,
  'Les doublons recyclés, les ventes au marché, et chaque série ou édition complétée.',
  'Elles n’ont aucune valeur réelle et ne s’achètent pas.',
]);

const helps = {
  energie: ['Énergie et pièces', energyHelp],
  collection: ['Comment marche la collection', () => part('Tes doublons', [
    'Tu gardes toujours ton dernier exemplaire. À partir de deux, tu peux recycler, vendre ou échanger les autres : clique sur la carte.',
    `Recycler rapporte, selon la rareté : ${rarities.map(rarity => `${rarity} <b>${recycleRewards[rarity]}</b>`).join(', ')}.`,
  ]) + part('Compléter', [
    'Chaque série et chaque édition complétée rapporte des pièces, une seule fois. Elles se récupèrent sur la page Objectifs.',
    'Ouvre une carte pour voir en combien de boosters elle tombe en moyenne.',
  ])],
  objectifs: ['Comment marchent les objectifs', () => part('Chaque jour', [
    `Trois quêtes, <b>${questCoins}</b> pièces en tout. Elles repartent de zéro à <b>${reset()}</b> : récupère tes pièces avant.`,
    'Une partie de mini-jeu compte, gagnée ou perdue.',
  ]) + part('À ton rythme', [
    'Les récompenses de collection et les défis cachés se gagnent une seule fois et n’expirent pas.',
    'Les médailles marquent tes paliers. Elles ne rapportent pas de pièces.',
  ])],
  jeux: ['Comment marchent les jeux', () => part('Les pièces du jour', [
    `Chaque jeu a un maximum de pièces par jour, <b>${gameCoins}</b> pour les cinq. Tant qu’il n’est pas atteint, tu peux rejouer pour gagner le reste.`,
    'Une défaite ne coûte rien. Une nouvelle grille t’attend.',
    `Les compteurs repartent de zéro à <b>${reset()}</b>.`,
    'Les parties libres sont sans limite, et sans récompense.',
  ])],
  tour: ['Comment marche la Route', () => part('Une arène', [
    `Trois étapes : un quiz (<b>${quizPass}</b> bonnes réponses sur ${quizLength}, un essai par jour), une mission de cartes, puis l’adversaire.`,
    'Entre d’abord dans l’arène. Seules les cartes des boosters ouverts ensuite comptent, pas celles que tu as déjà.',
    'Il faut des cartes de l’édition de la route. Seule exception : la carte de l’adversaire compte dans toutes les éditions.',
    `Tu peux changer de mission une fois par jour gratuitement, puis pour ${rerollPrice} pièces.`,
    `Chaque badge donne <b>${badgeEnergy}</b> d’énergie bonus.`,
  ]) + part('Le Conseil et la ceinture', [
    `Après toutes les arènes, bats quatre adversaires à la suite avec une énergie à part, <b>${councilEnergy}</b> au départ. Ton énergie normale ne bouge pas, et ces cartes n’entrent pas dans ta collection.`,
    `Un essai par jour. Gagner donne <b>${councilReward}</b> d’énergie bonus et ouvre le main event.`,
    `Le main event donne la ceinture, un titre et <b>${beltEnergy}</b> d’énergie bonus, puis ouvre la route suivante.`,
  ]) + part('Les secrets', [
    'Une phrase apparaît après certains badges. Trouve ce qu’elle cache pour ouvrir une mission et gagner un badge caché.',
  ])],
  marche: ['Comment marche le marché', () => part('Acheter', [
    'La meilleure offre gagne la carte à la fin du temps.',
    'Tes pièces sont réservées dès que tu mises, et rendues si quelqu’un offre plus.',
  ]) + part('Vendre', [
    'Tu vends seulement des doublons : ton dernier exemplaire reste à toi.',
    'La vente dure une heure, avec un prix de départ de 1 à 10 000 pièces. Le marché ne prend aucune commission.',
    'Sans offre, la carte te revient.',
  ])],
  echanges: ['Comment marchent les échanges', () => part('Un échange', [
    'Tu proposes un doublon contre un doublon d’un autre joueur. Aucune pièce n’est demandée.',
    'Ta carte est mise de côté tant que l’autre n’a pas répondu. S’il refuse, ou si tu retires ta proposition, elle te revient.',
    'Chacun garde toujours son dernier exemplaire.',
  ])],
};

export const helpLine = id => `<p class="help-line"><button type="button" class="ul-link" data-help="${id}">Comment ça marche</button></p>`;
export function openHelp(id) {
  const [title, body] = helps[id];
  openDialog({ title, body: `${body()}<div class="modal-foot"><button type="button" class="btn-white" data-act="close">Compris</button></div>` });
}
