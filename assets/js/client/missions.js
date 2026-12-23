// Draws a card mission: what is left to find, and the fastest boosters for it.
import { activeMission, advances, planMission } from '../road.js';
import { roadOfYear, secretDone, secretMission, secrets, secretWon } from '../secrets.js';
import { book } from './api.js';
import { state, toast } from './core.js';
import { esc, icon, progressBar } from './markup.js';
import { isPinned, togglePin } from './preferences.js';

export const missionRows = (mission, have) => `<ul class="parts">${mission.map((part, index) => {
  const done = have[index] >= part.need;
  return `<li class="${done ? 'done' : ''}"><span><b>${part.need} ${esc(part.label)}</b>${part.note ? `<i>${esc(part.note)}</i>` : ''}</span>
    <span class="part-bar">${progressBar(have[index], part.need, done ? 'solid' : '')}<code>${have[index]}/${part.need}</code>${done ? icon('check', 14, '', 3) : ''}</span></li>`;
}).join('')}</ul>`;

const plans = new Map();
function planOf(mission, have) {
  const key = JSON.stringify([mission.map(part => [part.need, part.label]), have]);
  if (!plans.has(key)) plans.set(key, planMission(mission, have, book));
  return plans.get(key);
}

/** One line for each booster to open: its name, how many on average, and their energy. */
export const missionSteps = (mission, have) => `<div class="steps"><p>Le plus rapide, en moyenne</p>${planOf(mission, have).map(({ edition, boosters, energy, parts }) =>
  `<a class="step" href="?edition=${edition.id}"><span><b>${esc(edition.name)}</b>${parts.length < mission.length ? `<i>pour ${parts.map(part => `${mission[part].need - have[part]} ${esc(mission[part].label)}`).join(' et ')}</i>` : ''}</span>
    <code>${Math.round(boosters)} booster${Math.round(boosters) > 1 ? 's' : ''}, ${Math.round(energy)} d’énergie</code>${icon('chevron-right', 16)}</a>`).join('')}</div>`;

export const arenaQuest = (champion, slot) => `arena:${champion.id}:${slot}`;
export const secretQuest = secret => `secret:${secret.id}`;

/** The link that pins one quest on the page of boosters, or takes its pin off. */
export function pinLink(id) {
  const on = isPinned(id);
  return `<button type="button" class="ul-link pin-link" id="pin-${id}" data-act="pin" data-id="${id}">${icon(on ? 'pin-off' : 'pin', 16)}<span>${on ? 'Retirer l’épingle' : 'Épingler sur la page des boosters'}</span></button>`;
}
export const pinActions = {
  pin({ dataset: { id } }, draw) {
    const on = togglePin(id);
    draw();
    toast(on ? 'Quête épinglée sur la page des boosters.' : 'Quête retirée de la page des boosters.');
  },
};

/** One pinned quest: what is left, how far it is, whether the booster on screen helps, and the booster to aim at. */
function pinRow({ title, where, mission, have, done, next, editions }, edition) {
  const need = mission.reduce((sum, part) => sum + part.need, 0);
  const got = mission.reduce((sum, part, index) => sum + Math.min(part.need, have[index] ?? 0), 0);
  const left = mission.find((part, index) => (have[index] ?? 0) < part.need);
  // Cards out of one booster cannot be planned like the others: the plan leaves them aside, and the road's edition stays the aim.
  const plan = done ? [] : planOf(mission, have.map((count, index) => (mission[index].pack ? mission[index].need : count)));
  const aim = plan[0]?.edition ?? book.editions.find(edition => editions.includes(edition.id));
  const helps = !done && advances(book, edition, mission, have);
  const link = done ? `<a class="ul-link" href="tour">${esc(next)}</a>`
    : helps && aim === edition ? '' : `<a class="ul-link" href="?edition=${aim.id}">Viser ${esc(aim.name)}</a>`;
  return `<li><p class="pin-q"><b>${esc(left ? `${left.need - (have[mission.indexOf(left)] ?? 0)} ${left.label}` : title)}</b><code>${got}/${need}</code></p>
    ${progressBar(got, need, done ? 'solid' : '')}<p class="pin-foot"><span>${esc(where)}</span>${helps ? `<span class="pin-ok">${icon('check', 14, '', 3)}Cette extension la fait avancer</span>` : ''}${link}</p></li>`;
}

/** The quests in progress: the arena, then the secrets of the road. */
export function runningQuests() {
  const player = state.game.player;
  const quests = [];
  const active = activeMission(player);
  if (active) {
    const { champion, slot, mission, have, done } = active;
    quests.push({ id: arenaQuest(champion, slot), editions: champion.editions, title: champion.name, where: `${slot === 'champion' ? 'Le champion' : 'Mission'} · ${champion.name}`, mission, have, done,
      next: slot === 'champion' ? `Prendre ${champion.master ? 'la ceinture' : 'le badge'}` : 'Répondre au quiz' });
  }
  for (const secret of secrets) {
    const mission = secretMission(player, secret);
    const progress = player.road?.secrets?.[secret.id];
    if (!progress || secretWon(player, secret)) continue;
    const { editions } = roadOfYear(secret.year);
    const id = secretQuest(secret);
    if (!mission) { quests.push({ id, editions, title: secret.name, where: `Secret · ${secret.name}`, mission: [], have: [], done: true, next: 'Faire ton choix' }); continue; }
    quests.push({ id, editions, title: secret.name, where: `Secret ${secret.year} · ${secret.name}`, mission, have: progress.have, done: secretDone(player, secret), next: 'Prendre le badge' });
  }
  return quests;
}

/** The pinned quests, for the page of boosters. The booster on screen is the one of `edition`. */
export function pinnedQuests(edition) {
  const quests = runningQuests().filter(({ id }) => isPinned(id));
  if (!quests.length) return '';
  const shown = quests.slice(0, 4);
  return `<section class="event-card card-hard mission-pin"><p class="pin-head"><span>${icon('pin', 14)}Quêtes épinglées</span><a class="ul-link" href="tour">Route de WrestleMania</a></p>
    <ul class="pins">${shown.map(quest => pinRow(quest, edition)).join('')}</ul>${quests.length > shown.length ? `<p class="ev-muted">Et ${quests.length - shown.length} autre${quests.length - shown.length > 1 ? 's' : ''} sur la route.</p>` : ''}</section>`;
}
