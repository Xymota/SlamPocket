import { backs } from '../../profile.js';
import { friendGains, friendLevel, friendship, friendSteps, giftEnergy, giftReady, hasGold, hugsLeft, hugsPerDay, isGold, stepReady, stepsReady } from '../../partner.js';
import { dayEnd } from '../../game.js';
import { number } from '../aide.js';
import { applyBoosty, boostyButton } from '../buddy.js';
import { send, state } from '../core.js';
import { cardBack, coin, countdown, esc, icon, progressBar } from '../markup.js';
import { boostySize, boostySizes, setBoostySize } from '../preferences.js';

const choice = (act, options, now, label) => `<div class="seg" role="group" aria-label="${label}">${options.map(([id, name]) => `<button type="button" id="${act}-${id}" data-act="${act}" data-id="${id}" class="${id === now ? 'on' : ''}" aria-pressed="${id === now}">${name}</button>`).join('')}</div>`;

function side(player) {
  const size = boostySize();
  return `<div class="friend-side"><div class="friend-stage${isGold(player) ? ' gold' : ''}">${boostyButton('boosty-stage')}</div>
    <p class="muted friend-tip">Clique sur lui pour un câlin</p>
    ${hasGold(player) ? choice('gold', [['non', 'Couleurs normales'], ['oui', 'En or']], isGold(player) ? 'oui' : 'non', 'Couleurs de Boosty') : ''}
    <div class="friend-size"><h2>Sa taille sur les pages</h2>${choice('size', boostySizes, size, 'Taille de Boosty sur les pages')}
      <p class="muted">${size === 'non' ? 'Boosty reste ici et ne te suit plus. Ton amitié continue de monter.' : 'Réglage gardé sur cet appareil.'}</p></div></div>`;
}

function gift(player) {
  const ready = giftReady(player);
  return `<section class="friend-box card-hard"><h2>${icon('gift', 20)}Cadeau du jour</h2><p>${giftEnergy(player)} d’énergie bonus.</p>
    ${ready ? '<button type="button" class="btn-open" data-act="gift">Prendre le cadeau</button>' : `<p class="friend-wait">${icon('check', 16, '', 3)}<span>Pris aujourd’hui. Le prochain dans ${countdown(dayEnd(player))}.</span></p>`}</section>`;
}

/** The picture of what a step gives. */
function prize({ back, energy, coins, gift: raised, gold }) {
  if (back) return cardBack(backs.find(({ id }) => id === back));
  if (coins) return coin(24);
  return icon(energy ? 'zap' : raised > 1 ? 'gift' : gold ? 'crown' : 'handshake', 22);
}

function next(player) {
  const step = friendSteps[friendLevel(player)];
  if (!step) return `<section class="friend-box card-hard"><h2>${icon('trophy', 20)}Dernier palier atteint</h2><p>Boosty n’a plus de secrets pour toi. Le cadeau du jour continue.</p></section>`;
  return `<section class="friend-box card-hard friend-next"><div><h2>${icon('heart', 20)}Prochain palier</h2><p>${esc(step.text)}.</p><p class="muted">Encore ${number(step.need - friendship(player))} d’amitié.</p></div><span class="friend-prize">${prize(step)}</span></section>`;
}

const gains = player => [
  ['Ouvrir des boosters', `+${friendGains.energy} par énergie dépensée`],
  ['Gagner un jeu du jour', `+${friendGains.game}, une fois par jeu`],
  ['Récupérer une quête du jour', `+${friendGains.quest}`],
  ['Gagner un badge d’arène ou une ceinture', `+${friendGains.badge}`],
  ['Lui faire un câlin, ici ou sur le site', `+${friendGains.hug}, ${hugsPerDay} fois par jour (${hugsPerDay - hugsLeft(player)}/${hugsPerDay})`],
];

function stepRow(player, level, step, index) {
  const place = index + 1;
  const reached = place <= level;
  const end = stepReady(player, place) ? `<button type="button" class="btn-green-sm" id="step-${place}" data-act="step" data-id="${place}">Récupérer</button>`
    : reached ? icon('check', 18, 'friend-ok', 3) : `<span class="friend-need">${icon('lock', 14)}<code>${number(step.need)}</code></span>`;
  return `<li class="${reached ? 'done' : ''}"><b>${place}</b><span class="friend-prize">${prize(step)}</span><span>${esc(step.text)}</span>${end}</li>`;
}

export function render() {
  const { player } = state.game;
  const level = friendLevel(player);
  const points = friendship(player);
  const from = friendSteps[level - 1].need;
  const step = friendSteps[level];
  const waiting = stepsReady(player).length;
  return `<div class="page-col friend"><h1 class="h-page">Mon partenaire</h1><p class="lead">Boosty t’accompagne partout sur le site, et votre amitié grandit avec ce que tu fais.</p>
    <div class="friend-cols">${side(player)}<div class="friend-main">
      <div class="friend-name"><h2>Boosty</h2><span>Palier ${level}</span></div>
      ${progressBar(step ? points - from : 1, step ? step.need - from : 1, 'friend-bar')}
      <p class="friend-points"><b>${number(points)}</b> d’amitié${step ? `, encore <b>${number(step.need - points)}</b> avant le palier ${level + 1}` : ''}</p>
      <div class="friend-boxes">${gift(player)}${next(player)}</div>
      <section class="obj-sec"><div class="sec-head"><h2>Ce qui fait monter l’amitié</h2></div><ul class="friend-gains">${gains(player).map(([what, gain]) => `<li><span>${what}</span><b>${gain}</b></li>`).join('')}</ul></section>
      <section class="obj-sec"><div class="sec-head"><h2>Les paliers</h2>${waiting ? `<p class="muted-sm">${waiting} récompense${waiting > 1 ? 's' : ''} à récupérer</p>` : ''}</div><ol class="friend-steps">${friendSteps.map((entry, index) => stepRow(player, level, entry, index)).join('')}</ol>
        <p class="muted friend-note">Les dos gagnés se choisissent dans <a class="ul-link" href="joueur?vue=dos">Dos de cartes</a>. S’absenter ne fait rien perdre.</p></section>
    </div></div></div>`;
}

export const actions = {
  gift: () => send({ type: 'partner-gift' }, `Cadeau pris : +${giftEnergy(state.game.player)} d’énergie bonus.`),
  step: ({ dataset: { id } }) => send({ type: 'partner-step', id }, `Palier ${id} : ${friendSteps[id - 1].text}.`),
  gold: ({ dataset: { id } }) => ((id === 'oui') === isGold(state.game.player) ? undefined : send({ type: 'partner-gold' })),
  size({ dataset: { id } }, draw) { setBoostySize(id); applyBoosty(); draw(); },
};
