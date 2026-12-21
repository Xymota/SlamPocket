// The council of WrestleMania: four opponents in a row, with an energy of its own. Only the current opponent's quests are shown.
import { councilWon, currentRoute, planMission, portraitOf } from '../../road.js';
import {
  councilBudget, councilEnergy, councilMaxPacks, councilPrice, councilReward, councilRests, councilRun, opponentsOf, passed, rumbleOpen, starSteps,
} from '../../rumble.js';
import { book } from '../api.js';
import { cardFace, cardInfo, openDialog, send, state } from '../core.js';
import { battery, countdown, esc, icon, progressBar } from '../markup.js';
import { play } from '../sound.js';

const player = () => state.game.player;
const route = () => currentRoute(player());
const runOf = () => councilRun(player());
let chosen;
let packs = 1;

/** Only the boosters of the road count here. */
const editions = () => book.editions.filter(edition => route().editions.includes(edition.id));
const current = () => editions().find(edition => edition.id === chosen) ?? editions()[0];
const most = edition => Math.min(councilMaxPacks, Math.floor(runOf().energy / councilPrice(route(), edition)));
const boosters = count => `${count} booster${count > 1 ? 's' : ''}`;

/** The opponents: those already beaten, the current one, then hidden ones. */
const line = stage => `<ol class="foes">${opponentsOf(route()).map((foe, index) => {
  const status = index < stage ? 'out' : index === stage ? 'now' : '';
  const seen = index <= stage;
  const portrait = seen ? portraitOf(book, { name: foe.name.split(' et ')[0], editions: route().editions }) : undefined;
  const face = portrait ? cardFace(portrait.id) : `<span class="medallion">${icon(seen ? 'users' : 'lock', 24)}</span>`;
  return `<li class="${status}" ${status === 'now' ? 'aria-current="step"' : ''}>${face}
    <strong>${seen ? esc(foe.name) : `Adversaire ${index + 1}`}</strong><span>${status === 'out' ? 'Battu' : status === 'now' ? `${foe.pass} quêtes sur 3` : 'Caché'}</span></li>`;
}).join('')}</ol>`;

const plans = new Map();
function quickest(part, have) {
  const key = `${part.need}:${part.label}:${have}`;
  if (!plans.has(key)) plans.set(key, planMission([part], [have], book).map(step => ({ ...step, energy: step.boosters * councilPrice(route(), step.edition) }))[0]);
  return plans.get(key);
}

function questCard(part, have) {
  const done = have >= part.need;
  const step = done ? undefined : quickest(part, have);
  return `<div class="foe-part ${done ? 'done' : ''}"><p><b>${part.need} ${esc(part.label)}</b>${done ? icon('check', 18, '', 3) : ''}</p>
    <span class="part-bar">${progressBar(have, part.need, done ? 'solid' : '')}<code>${have}/${part.need}</code></span>
    ${step ? `<p class="muted">Environ ${boosters(Math.round(step.boosters))}, ${Math.round(step.energy)} d’énergie</p>` : ''}</div>`;
}

const starsText = () => `★★ s’il te reste ${starSteps[0]} d’énergie à la fin, ★★★ avec ${starSteps[1]}.`;

function fightPanel() {
  const { energy, start, stage, have } = runOf();
  const foe = opponentsOf(route())[stage];
  const edition = current();
  const limit = most(edition);
  packs = Math.max(1, Math.min(packs, limit || 1));
  const options = editions().map(item => `<option value="${item.id}" ${item === edition ? 'selected' : ''}>${esc(item.name)} (${councilPrice(route(), item)} d’énergie ici)</option>`).join('');
  const count = passed(foe, have);
  const full = start ?? councilBudget(player());
  return `${line(stage)}
    <div class="rumble-energy"><p>${battery(26)}<b>${energy}</b> d’énergie de WrestleMania</p>${progressBar(energy, full)}<p class="muted">${starsText(full)}</p></div>
    <div class="foe-head"><h3>${esc(foe.name)}</h3><p class="muted">${esc(foe.match)}</p><p>${count}/${foe.pass} quête${count > 1 ? 's réussies' : ' réussie'}. Il en faut deux sur trois, et une carte compte pour toutes à la fois.</p></div>
    <div class="foe-parts">${foe.mission.map((part, index) => questCard(part, have[index])).join('')}</div>
    <div class="rumble-open"><label>Booster <select id="rumble-edition" class="select-box" data-input="rumbleEdition">${options}</select></label>
      <label>Nombre <select id="rumble-packs" class="select-box" data-input="rumblePacks">${Array.from({ length: Math.max(1, limit) }, (_, index) => `<option ${index + 1 === packs ? 'selected' : ''}>${index + 1}</option>`).join('')}</select></label>
      <button type="button" class="btn-open" data-act="rumbleOpen" ${limit ? '' : 'disabled'}>Ouvrir ${boosters(packs)}</button></div>
    ${limit ? '' : '<p class="muted">Ce booster coûte trop cher pour ton énergie. Choisis-en un autre.</p>'}
    <button type="button" class="ul-link rumble-quit" data-act="rumbleQuit">Abandonner ce Conseil</button>`;
}

/** Empty until every arena of the open road is won, and once its council is won. */
export function rumblePanel() {
  if (!rumbleOpen(player()) || councilWon(player(), route())) return '';
  const budget = councilBudget(player());
  const extra = budget - councilEnergy;
  let body;
  if (runOf()) body = fightPanel();
  else if (councilRests(player())) {
    body = `${line(-1)}<p class="quiz-q">Tu es battu pour aujourd’hui.</p>
      <p>Tu reviens dans ${countdown(Date.parse(player().daily.date + 'T00:00:00Z') + 86_400_000)}, avec ${budget} d’énergie.</p>`;
  } else {
    body = `${line(-1)}<p>Quatre adversaires de ${esc(route().wrestlemania)} à battre à la suite, avec ${budget} d’énergie réservée à WrestleMania. Ce qui est dépensé est perdu : rien ne se recharge entre deux adversaires.
      Ton énergie normale ne bouge pas, et les cartes tirées ici n’entrent pas dans ta collection.</p>
      <p class="muted">${starsText(budget)} ${extra ? `Tu as ${extra} d’énergie en plus grâce à tes défaites.` : 'Un essai par jour : chaque défaite te donne un peu plus d’énergie pour le suivant.'}</p>
      <button type="button" class="btn-open" data-act="rumbleStart">Entrer à WrestleMania</button>`;
  }
  return `<section class="rumble" aria-label="Le Conseil de WrestleMania"><h2>Le Conseil de ${esc(route().wrestlemania)}</h2>${body}</section>`;
}

/** The cards drawn, those that counted first. */
function showDraw(foe, edition, [status, ...rest]) {
  const stars = status === 'won' ? Number(rest.shift()) : 0;
  const cards = rest.map(id => ({ id, hit: foe.mission.some(part => part.match(book.byId.get(id))) }))
    .sort((a, b) => b.hit - a.hit || cardInfo(b.id).level - cardInfo(a.id).level);
  const good = cards.filter(card => card.hit).length;
  const [title, text] = {
    won: [`${foe.name} est battu. Le Conseil est à toi, ${'★'.repeat(stars)} !`, `+${councilReward} d’énergie bonus. Le main event de WrestleMania t’attend, ceinture en jeu.`],
    next: [`${foe.name} est battu !`, 'Au suivant : son nom apparaît sur le chemin.'],
    lost: ['Plus d’énergie : tu perds ce WrestleMania.', `Demain, tu repars avec ${councilBudget(player())} d’énergie.`],
    open: [good ? `${good} carte${good > 1 ? 's' : ''} pour tes quêtes.` : 'Aucune carte utile cette fois.', good ? 'Les cartes qui comptent sont devant.' : 'Essaie encore, ou change de booster.'],
  }[status];
  play(status === 'won' || status === 'next' ? 'rare' : 'flip');
  openDialog({
    title: `${edition.name}, ${boosters(rest.length / edition.packSize)}`, cls: 'wide', body: `<p class="quiz-q">${esc(title)}</p><p class="muted">${esc(text)}</p>
      <div class="reveal-grid small rumble-draw">${cards.map(card => `<span class="${card.hit ? 'hit' : 'out'}">${cardFace(card.id)}</span>`).join('')}</div>
      <div class="modal-foot"><button type="button" class="btn-open" data-act="close">Continuer</button></div>`,
  });
}

export const rumbleInputs = {
  rumbleEdition(value, draw) { chosen = value; draw(); },
  rumblePacks(value, draw) { packs = Number(value); draw(); },
};
export const rumbleActions = {
  rumbleStart: () => send({ type: 'council-start' }, `La cloche sonne. ${opponentsOf(route())[0].name} t’attend !`),
  async rumbleOpen() {
    const foe = opponentsOf(route())[runOf().stage];
    const edition = current();
    const data = await send({ type: 'council-open', edition: edition.id, packs });
    if (data) showDraw(foe, edition, data.result);
  },
  rumbleQuit() {
    const { dialog } = openDialog({
      title: 'Abandonner ce Conseil', body: '<p>Cela compte comme une défaite. Tu recommences demain depuis le premier adversaire, avec un peu plus d’énergie.</p><button type="button" class="btn-green-sm" data-act="yes">Abandonner</button>',
      actions: { yes: () => { dialog.close(); send({ type: 'council-quit' }, 'À demain pour un nouveau WrestleMania.'); } },
    });
  },
};
