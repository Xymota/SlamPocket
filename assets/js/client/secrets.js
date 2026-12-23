// Draws the secrets of the road, and tells the server when the player finds one.
import { roadOf, routeBadges } from '../road.js';
import { hasItem, isOpen, items, secretClaim, secretDone, secretFace, secretMission, secrets, secretsOf, secretTitle, secretWon } from '../secrets.js';
import { openDialog, send, state } from './core.js';
import { pinned } from './preferences.js';
import { badgeColor } from './colors.js';
import { badge, esc, icon } from './markup.js';
import { missionRows, missionSteps } from './missions.js';

const player = () => state.game.player;

/** Asks the server to reveal a secret, when its sentence is already visible. */
export const findSecret = (id, proof = {}) => (isOpen(player(), id) ? send({ type: 'secret-find', id, ...proof }) : undefined);

const rewardText = secret => {
  const { reward } = secret;
  const title = secretTitle(player(), secret) ?? (secret.choice?.some(item => item.title) ? 'selon ton choix' : undefined);
  return [
    title && (title === 'selon ton choix' ? 'un titre selon ton choix' : `le titre « ${title} »`), reward.energy && `${reward.energy} d’énergie bonus`,
    reward.coins && `${reward.coins.toLocaleString('fr-FR')} pièces`, reward.item && `un objet, ${items[reward.item].name.toLowerCase()}`,
  ].filter(Boolean).join(' et ');
};

function secretCard(secret) {
  const progress = roadOf(player()).secrets[secret.id];
  const mission = secretMission(player(), secret);
  const done = secretDone(player(), secret);
  const face = secretFace(player(), secret);
  const body = !mission
    ? `<p>Fais ton choix. Il est définitif.</p><div class="qc-pick">${secret.choice.map(({ label }, index) => `<button type="button" class="btn-white" data-act="secretChoose" data-id="${secret.id}" data-choice="${index}">${esc(label)}</button>`).join('')}</div>`
    : missionRows(mission, progress.have) + (done
      ? `<button type="button" class="btn-open" data-act="secretClaim" data-id="${secret.id}">Prendre le badge ${esc(face.badge)}</button>`
      // Cards out of one booster cannot be planned like the others: the plan leaves them aside.
      : missionSteps(mission, progress.have.map((have, index) => (mission[index].pack ? mission[index].need : have))));
  return `<section class="stage" style="--ev:${badgeColor(face)}"><header><h3>${esc(secret.name)}</h3><span class="stage-state">${done ? 'Réussi' : 'En cours'}</span></header>
    <p class="muted">À gagner : le badge ${esc(face.badge)} et ${esc(rewardText(secret))}.</p>${body}</section>`;
}

/** A secret on the road, smaller than an arena. Nothing is said about the ones that are still to be found. */
export function secretNode(secret) {
  const card = (cls, top, text, color) => `<li class="node hint ${cls}" ${color ? `style="--ev:${color}"` : ''}>${top}<span class="nsub">${text}</span></li>`;
  if (secretWon(player(), secret)) return card('won', `${badge(secretFace(player(), secret), true, 62)}<strong>${esc(secret.name)}</strong>`, `${icon('check', 14, '', 3)}Badge caché`, badgeColor(secretFace(player(), secret)));
  if (player().road?.secrets?.[secret.id]) {
    return card('on', `<span class="medallion">${icon(secret.icon, 24)}</span><strong>${esc(secret.name)}</strong>`, secretDone(player(), secret) ? 'Réussi : prends ton badge' : 'Secret en cours', badgeColor(secretFace(player(), secret)));
  }
  if (!isOpen(player(), secret.id)) return card('shut', '<strong>???</strong>', 'Plus loin sur la route');
  const needs = Object.values(items).some(({ opens }) => opens === secret.id);
  return card('open', `<strong>???</strong><i>${esc(secret.phrase)}</i>`, needs ? `${icon('lock', 12)}Il te manque quelque chose` : 'À découvrir');
}

export function secretsPanel(route) {
  const list = secretsOf(route);
  const badges = routeBadges(player(), route);
  const found = list.filter(({ id }) => player().road?.secrets?.[id]);
  const won = found.filter(secret => secretWon(player(), secret));
  const running = found.filter(secret => !won.includes(secret));
  const open = list.filter(({ id }) => isOpen(player(), id));
  const locked = list.filter(({ after }) => after > badges).length;
  const bag = Object.entries(items).filter(([id]) => hasItem(player(), id)).map(([, item]) => item);
  return `<h2 class="h2-big">Les secrets</h2>
    <p class="sub-lead">${badges ? `Chaque phrase cache un secret à découvrir sur le site. ${found.length} sur ${list.length} trouvé${found.length > 1 ? 's' : ''}.` : 'Gagne ton premier badge pour entendre la première rumeur.'}</p>
    ${running.length ? `<label class="setting pin"><span>Épingler mes quêtes sur la page des boosters</span><input type="checkbox" role="switch" id="pin-secrets" data-input="pin" ${pinned() ? 'checked' : ''}></label><div class="stages secrets-on">${running.map(secretCard).join('')}</div>` : ''}
    ${open.length ? `<div class="qgrid pistes">${open.map(({ phrase }) => `<article class="piste"><p class="p-q"><b>???</b><i>${esc(phrase)}</i></p></article>`).join('')}</div>` : ''}
    ${locked && badges ? `<p class="muted secrets-next">${locked > 1 ? `${locked} autres phrases arrivent` : 'Une dernière phrase arrive'} avec les prochains badges.</p>` : ''}
    ${won.length ? `<div class="badge-box">${won.map(secret => `<figure>${badge(secretFace(player(), secret), true)}<figcaption>${esc(secret.name)}</figcaption></figure>`).join('')}</div>` : ''}
    ${bag.length ? `<h2 class="h2-big">Ton sac</h2><ul class="sack">${bag.map(({ name, icon: symbol, text, opens, used }) => `<li><span class="medallion">${icon(symbol, 26)}</span><span><b>${esc(name)}</b>${esc(player().road.secrets[opens] ? used : text)}</span></li>`).join('')}</ul>` : ''}`;
}

/** Secrets that were just found, and those that are ready to be won. */
export const secretNotices = () => secrets.filter(secret => player().road?.secrets?.[secret.id] && !secretWon(player(), secret))
  .map(secret => (secretDone(player(), secret)
    ? [secretClaim(secret), 'tour', `Secret réussi : prends le badge ${secretFace(player(), secret).badge}.`]
    : ['found:' + secret.id, 'tour', `Secret découvert : ${secret.name}.`]));

export const secretActions = {
  secretChoose: ({ dataset: { id, choice } }) => send({ type: 'secret-choose', id, answer: Number(choice) }, 'Choix enregistré. Ta mission commence.'),
  async secretClaim({ dataset: { id } }) {
    const secret = secrets.find(item => item.id === id);
    if (!await send({ type: 'secret-claim', id })) return;
    const { item } = secret.reward;
    openDialog({
      title: `Badge ${secretFace(player(), secret).badge}`, body: `<div class="badge-won">${badge(secretFace(player(), secret), true, 170)}<p class="quiz-q">Secret percé : ${esc(secret.name)}.</p>
        <p>Tu gagnes ${esc(rewardText(secret))}.${item ? ' ' + esc(items[item].text) : ''}</p><button type="button" class="btn-green-sm" data-act="close">Continuer</button></div>`,
    });
  },
};
