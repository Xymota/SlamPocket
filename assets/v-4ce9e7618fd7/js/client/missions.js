// Draws a card mission and its pins: what is left to find, and on the page of boosters, the fastest booster for it.
import { activeMission, advances, planMission } from '../road.js';
import { roadOfYear, secretDone, secretMission, secrets, secretWon } from '../secrets.js';
import { book } from './api.js';
import { state, toast } from './core.js';
import { esc, icon, progressBar } from './markup.js';
import { isPinned, startPins, togglePin } from './preferences.js';

/** The link that pins one objective on the page of boosters, or takes its pin off. */
export function pinLink(id, label) {
  const on = isPinned(id);
  const text = on ? 'Retirer l’épingle' : 'Épingler sur la page des boosters';
  return `<button type="button" class="ul-link pin-link" id="pin-${id}" data-act="pin" data-id="${id}" aria-label="${esc(`${text} : ${label}`)}">${icon(on ? 'pin-off' : 'pin', 16)}<span>${text}</span></button>`;
}
export const pinActions = {
  pin({ dataset: { id } }, draw) {
    const on = togglePin(id);
    draw();
    toast(on ? 'Objectif épinglé sur la page des boosters.' : 'Objectif retiré de la page des boosters.');
  },
};
/** The pins of a mission start with this, followed by the place of the objective. Another mission of the arena has other pins. */
export const arenaPins = ({ arena, champion }, slot) => `arena:${champion.id}:${slot}:${arena.rolls[slot]}`;
export const secretPins = secret => `secret:${secret.id}`;

/** The objectives of a mission. With `pins`, each one has its own link; a finished one can only lose its pin. */
export const missionRows = (mission, have, pins) => `<ul class="parts">${mission.map((part, index) => {
  const done = have[index] >= part.need;
  const pin = pins && `${pins}:${index}`;
  return `<li class="${done ? 'done' : ''}"><span><b>${part.need} ${esc(part.label)}</b>${part.note ? `<i>${esc(part.note)}</i>` : ''}</span>
    <span class="part-bar">${progressBar(have[index], part.need, done ? 'solid' : '')}<code>${have[index]}/${part.need}</code>${done ? icon('check', 14, '', 3) : ''}</span>${pin && (!done || isPinned(pin)) ? pinLink(pin, `${part.need} ${part.label}`) : ''}</li>`;
}).join('')}</ul>`;

/** The fastest edition for an objective. Cards out of one booster cannot be planned like the others: the road's edition is the aim. */
const aims = new WeakMap();
function aimOf(part, have, editions) {
  const known = aims.get(part);
  if (known?.have === have) return known.edition;
  const edition = (part.pack ? undefined : planMission([part], [have], book)[0]?.edition) ?? book.editions.find(({ id }) => editions.includes(id));
  aims.set(part, { have, edition });
  return edition;
}

const pinRow = (title, got, need, where, foot, done) => `<li><p class="pin-q"><b>${esc(title)}</b><code>${got}/${need}</code></p>
    ${progressBar(got, need, done ? 'solid' : '')}<p class="pin-foot"><span>${esc(where)}</span>${foot}</p></li>`;
const tick = text => `<span class="pin-ok">${icon('check', 14, '', 3)}${text}</span>`;

/** The rows of a quest: one for each pinned objective, with whether the booster on screen helps and the booster to aim at. A finished quest has a single row. */
function pinRows({ id, pins, title, where, mission, have, done, next, editions }, edition) {
  const chosen = mission.map((_, index) => index).filter(index => isPinned(`${pins}:${index}`));
  if (done) {
    if (!chosen.length && !isPinned(id)) return [];
    const need = mission.reduce((sum, part) => sum + part.need, 0);
    return [{ html: pinRow(title, need, need, where, `<a class="ul-link" href="tour">${esc(next)}</a>`, true) }];
  }
  return chosen.map(index => {
    const part = mission[index];
    const got = have[index] ?? 0;
    const row = (foot, over) => ({ over, html: pinRow(`${part.need} ${part.label}`, got, part.need, where, foot, over) });
    if (got >= part.need) return row(tick('Réussi'), true);
    const aim = aimOf(part, got, editions);
    const helps = advances(book, edition, [part], [got]);
    return row((helps ? tick('Cette extension la fait avancer') : '')
      + (helps && aim === edition ? '' : `<a class="ul-link" href="?edition=${aim.id}">Viser ${esc(aim.name)}</a>`), false);
  });
}

/** The quests in progress: the arena, then the secrets of the road. */
export function runningQuests() {
  const player = state.game.player;
  const quests = [];
  const active = activeMission(player);
  if (active) {
    const { champion, slot, mission, have, done } = active;
    quests.push({ id: `arena:${champion.id}:${slot}`, pins: arenaPins(active, slot), editions: champion.editions, title: champion.name, where: `${slot === 'champion' ? 'Le champion' : 'Mission'} · ${champion.name}`, mission, have, done,
      next: slot === 'champion' ? `Prendre ${champion.master ? 'la ceinture' : 'le badge'}` : 'Répondre au quiz' });
  }
  for (const secret of secrets) {
    const mission = secretMission(player, secret);
    const progress = player.road?.secrets?.[secret.id];
    if (!progress || secretWon(player, secret)) continue;
    const { editions } = roadOfYear(secret.year);
    const id = secretPins(secret);
    if (!mission) { quests.push({ id, pins: id, editions, title: secret.name, where: `Secret · ${secret.name}`, mission: [], have: [], done: true, next: 'Faire ton choix' }); continue; }
    quests.push({ id, pins: id, editions, title: secret.name, where: `Secret ${secret.year} · ${secret.name}`, mission, have: progress.have, done: secretDone(player, secret), next: 'Prendre le badge' });
  }
  return quests;
}

/** Keeps the pins of before: the objectives still to finish, or all of them when the quest is only waiting for its prize. */
export const keepPins = () => startPins(runningQuests().map(({ id, pins, mission, have, done }) => ({
  id, parts: mission.flatMap((part, index) => (done || (have[index] ?? 0) < part.need ? [`${pins}:${index}`] : [])),
})));

const mostRows = 6;
/** The pinned objectives, for the page of boosters, the finished ones last. The booster on screen is the one of `edition`. */
export function pinnedQuests(edition) {
  const rows = runningQuests().flatMap(quest => pinRows(quest, edition)).sort((a, b) => Number(a.over ?? false) - Number(b.over ?? false));
  if (!rows.length) return '';
  const more = rows.length - mostRows;
  return `<section class="event-card card-hard mission-pin"><p class="pin-head"><span>${icon('pin', 14)}Quêtes épinglées</span><a class="ul-link" href="tour">Route de WrestleMania</a></p>
    <ul class="pins">${rows.slice(0, mostRows).map(({ html }) => html).join('')}</ul>${more > 0 ? `<p class="ev-muted">Et ${more} autre${more > 1 ? 's' : ''} sur la route.</p>` : ''}</section>`;
}
