// The road to WrestleMania: one road for each edition, its arenas, the bonus slots, the council of WrestleMania and its main event.
import {
  activeMission, badgePrize, beltTitle, championQuiz, councilOpen, councilWon, currentChampion, currentRoute, hasBadge, missionDone, missionOf,
  portraitOf, quizLength, rerollPrice, roadOf, routeBadges, routeDone, routeOpen, routes,
} from '../../road.js';
import { caseFor, secretsOf, secretWon } from '../../secrets.js';
import { helpLine } from '../aide.js';
import { book } from '../api.js';
import { badgeColor, roadColor } from '../colors.js';
import { cardFace, openDialog, owned, send, state, toast } from '../core.js';
import { badge, battery, belt, esc, icon, progressBar, quizSummary } from '../markup.js';
import { missionRows, missionSteps } from '../missions.js';
import { pinned, setPinned } from '../preferences.js';
import { secretActions, secretNode, secretsPanel } from '../secrets.js';
import { rumbleActions, rumbleInputs, rumblePanel } from './rumble.js';

const player = () => state.game.player;
/** The road on screen: the open one, unless the player picks an earlier one. */
let shownYear;
const shown = () => routes.find(route => route.year === shownYear && routeOpen(player(), route)) ?? currentRoute(player()) ?? routes.at(-1);
const isOpenRoute = route => route === currentRoute(player());

function node(champion, index) {
  const won = hasBadge(player(), champion);
  const now = champion === currentChampion(player());
  const face = won || now ? badge(champion, won) : `<span class="medallion">${icon('lock', 24)}</span>`;
  return `<li class="node gym ${won ? 'won' : now ? 'now' : 'todo'}" style="--ev:${badgeColor(champion)}" ${now ? 'aria-current="step"' : ''}><span class="gym-top"><b>Arène ${index + 1}</b></span>${face}
    <strong>${esc(champion.name)}</strong><span class="nsub">${won ? 'Badge ' + esc(champion.badge) : now ? 'À toi de jouer' : esc(champion.event)}</span></li>`;
}
/** A place for a bonus objective, still to be written. */
const bonusSlot = () => `<li class="node hint shut"><span class="medallion">${icon('gift', 20)}</span><strong>Objectif bonus</strong><span class="nsub">À venir</span></li>`;
function leagueNode(cls, name, place, symbol, done, now, wait) {
  return `<li class="node gym ${cls} ${done ? 'won' : now ? 'now' : 'todo'}" ${now ? 'aria-current="step"' : ''}><span class="gym-top"><b>${place}</b></span><span class="medallion">${icon(done ? 'check' : symbol, 26)}</span>
    <strong>${name}</strong><span class="nsub">${done ? 'Gagné' : now ? 'À toi de jouer' : wait}</span></li>`;
}
const councilNode = route => leagueNode('council', 'Le Conseil', esc(route.wrestlemania), 'users', councilWon(player(), route), isOpenRoute(route) && councilOpen(player()), 'Après toutes les arènes');
const masterNode = route => leagueNode('main-event', esc(route.master.name), 'Main event', 'trophy', routeDone(player(), route), currentChampion(player()) === route.master, 'Après le Conseil');

/** The arenas of a road, with a slot after each one but the last: its secrets, or an empty slot while the road has none. */
function track(route) {
  // The completion bonus has no mission: it comes after the belt.
  const [bonus, others] = [secretsOf(route).filter(isBonus), secretsOf(route).filter(secret => !isBonus(secret))];
  return route.arenas.map((arena, index) => {
    const here = others.filter(({ after }) => after === index + 1);
    if (index === route.arenas.length - 1) return node(arena, index) + here.map(secretNode).join('');
    return node(arena, index) + (here.length ? here.map(secretNode).join('') : bonusSlot());
  }).join('') + councilNode(route) + masterNode(route) + bonus.map(secretNode).join('');
}
const isBonus = secret => !secret.mission.length && !secret.choice;

const stage = (title, status, body, cls = '') => `<section class="stage ${cls}"><header><h3>${title}</h3><span class="stage-state">${status}</span></header>${body}</section>`;
const won = `${icon('check', 14, '', 3)}Réussi`;

function quizStage(arena, champion) {
  const text = `<p>${quizLength} questions sur ${esc(champion.event)}. Il faut ${champion.pass === quizLength ? `${quizLength} bonnes réponses` : `au moins ${champion.pass} bonnes réponses`}.</p>`;
  if (arena.quiz === 'won') return stage('Le quiz', won, text, 'ok');
  if (arena.quizDay === player().daily.date) return stage('Le quiz', 'Raté', `${text}<p class="muted">De nouvelles questions arrivent à minuit, heure UTC.</p>`);
  return stage('Le quiz', 'À jouer', `${text}<p class="muted">${quizSeconds} secondes par question. Une fois lancé, quitter le quiz compte les questions restantes comme fausses.</p><button type="button" class="btn-green-sm" data-act="quiz">Répondre au quiz</button>`);
}

function missionStage(slot, title, active) {
  const { arena, champion } = active;
  const open = active.slot === slot;
  const mission = missionOf(player(), champion, slot, arena.rolls[slot]);
  const have = arena[slot] ?? mission.map(() => 0);
  const done = missionDone(mission, have);
  if (slot === 'champion' && !open) {
    return stage(title, `${icon('lock', 14)}Fermé`, `<p>${esc(champion.name)} t’attend quand tu as réussi le quiz et la mission de cartes.</p>`, 'shut');
  }
  if (done) {
    return stage(title, slot === 'champion' ? `${icon('check', 14, '', 3)}Battu` : won, missionRows(mission, have)
      + (slot === 'champion' ? `<button type="button" class="btn-open" data-act="badge">Prendre ${champion.master ? 'la ceinture' : `le badge ${esc(champion.badge)}`}</button>` : ''), 'ok');
  }
  const left = champion[slot].length - 1 - arena.rolls[slot];
  const free = roadOf(player()).freeRoll !== player().daily.date;
  const change = left ? `<button type="button" class="ul-link" data-act="reroll" data-id="${slot}" ${free || player().coins >= rerollPrice ? '' : 'disabled'}>Changer de mission (${free ? 'gratuit aujourd’hui' : `${rerollPrice} pièces`})</button>`
    : '<span class="muted">Tu as vu toutes les missions de cette étape.</span>';
  return stage(title, 'En cours', `${missionRows(mission, have)}${missionSteps(mission, have)}
    <div class="stage-foot"><button type="button" class="ul-link" data-act="eligible" data-id="${slot}">Cartes qui comptent</button>${change}
      ${caseFor(player()) && !champion.master ? '<button type="button" class="ul-link" data-act="cash">Encaisser la mallette</button>' : ''}</div>`);
}

function fight(route) {
  if (!isOpenRoute(route)) {
    const next = currentRoute(player());
    return `<section class="ring-side done"><div><h2 class="h2-big">${esc(beltTitle(route))}</h2><p>Tu as gagné cette route.${next ? ` La suivante t’attend : la route de ${esc(next.wrestlemania)}.` : ''}</p>
      ${next ? `<button type="button" class="btn-open" data-act="road" data-id="${next.year}">Voir la route ${next.year}</button>` : ''}</div></section>`;
  }
  const champion = currentChampion(player());
  if (!champion) return rumblePanel();
  const final = Boolean(champion.master);
  const index = route.arenas.indexOf(champion);
  const active = activeMission(player());
  const color = final ? roadColor(route.wrestlemania) : badgeColor(champion);
  const portrait = portraitOf(book, champion);
  const head = `${portrait ? `<div class="ring-card">${cardFace(portrait.id)}</div>` : ''}
    <div class="ring-head"><p class="ring-no">${final ? `Main event de ${esc(route.wrestlemania)}` : `Arène ${index + 1}, ${esc(champion.event)}`}</p><h2>${esc(champion.name)}</h2>
      <p class="muted">${esc(champion.match)}</p>
      <p>${final ? 'Ceinture' : 'Badge'} en jeu : <b>${esc(final ? beltTitle(route) : champion.badge)}</b>, avec ${badgePrize(player(), champion)} d’énergie bonus.</p>
      ${active ? `<label class="setting pin"><span>Épingler mes quêtes sur la page des boosters</span><input type="checkbox" role="switch" id="pin" data-input="pin" ${pinned() ? 'checked' : ''}></label>`
    : `<p class="muted">Dès que tu entres, les cartes de tes nouveaux boosters comptent pour la mission.</p><button type="button" class="btn-open" data-act="enter">Entrer dans l’arène</button>`}</div>`;
  return `<section class="ring-side" style="--ev:${color}" aria-label="Arène en cours">${head}</section>
    ${active ? `<div class="stages" style="--ev:${color}">${quizStage(active.arena, champion)}${missionStage('cards', 'La mission de cartes', active)}${missionStage('champion', final ? 'Le main event' : 'L’adversaire', active)}</div>` : ''}`;
}

/** The belts won, one for each road. */
function showcase() {
  const done = routes.filter(route => routeDone(player(), route));
  if (!done.length && !councilWon(player(), routes[0])) return '';
  return `<h2 class="h2-big">Ta vitrine</h2><div class="badge-box belts">${(done.length ? done : [routes[0]]).map(route => {
    const has = routeDone(player(), route);
    return `<figure class="showcase ${has ? '' : 'empty-slot'}">${belt(has, 260, route.wrestlemania)}<figcaption>${has ? `Gagnée contre ${esc(route.master.name)}` : `Se gagne contre ${esc(route.master.name)}`}</figcaption></figure>`;
  }).join('')}</div>`;
}

/** One tab for each road: the ones already open can be looked at again. */
const roadTabs = route => `<nav class="road-tabs" aria-label="Les routes">${routes.map(item => {
  const open = routeOpen(player(), item);
  const stars = roadOf(player()).stars?.[item.year];
  return `<button type="button" class="chip-tab ${item === route ? "on" : ""}" data-act="road" data-id="${item.year}" style="--wm:${roadColor(item.wrestlemania)}" ${open ? '' : 'disabled'} ${item === route ? 'aria-current="true"' : ''}>${open ? '' : icon('lock', 12)}${item.year}${stars ? ` ${'★'.repeat(stars)}` : ''}</button>`;
}).join('')}</nav>`;

export function render() {
  const { bonus } = roadOf(player());
  const route = shown();
  const hidden = secretsOf(route);
  const first = hidden.length > 0;
  return `<div class="page-col tour" style="--wm:${roadColor(route.wrestlemania)}"><div class="tour-hero"><div><h1 class="h-tour">Route de WrestleMania ${route.year}</h1>
      <p class="tour-lead">De l’après-${esc(route.from)} jusqu’à ${esc(route.wrestlemania)}. Bats chaque adversaire dans l’ordre avec les cartes de l’édition ${route.year}, puis le Conseil et le main event pour la ceinture.</p>${helpLine('tour')}</div>
      <div class="tour-stats"><p class="st-badges"><b>${routeBadges(player(), route)}</b> / ${route.arenas.length} badges</p>${first ? `<p class="st-secrets"><b>${hidden.filter(secret => secretWon(player(), secret)).length}</b> / ${hidden.length} secrets</p>` : ''}<p class="st-energy" title="Utilisée quand ta réserve normale est vide">${battery(22)} <b>${bonus}</b> en bonus</p></div></div>
    ${roadTabs(route)}
    <div class="path-card"><div class="path-scroll" data-scroll="path" tabindex="0" aria-label="Le chemin des arènes"><ol class="path-track">${track(route)}</ol></div></div>
    ${fight(route)}
    ${showcase()}<h2 class="h2-big">Ta boîte à badges ${route.year}</h2>
    <div class="badge-box">${route.arenas.map(champion => { const has = hasBadge(player(), champion); return `<figure class="${has ? '' : 'empty-slot'}">${badge(champion, has)}<figcaption>${has ? esc(champion.name) : 'Vide'}</figcaption></figure>`; }).join('')}</div>
    ${first ? secretsPanel(route) : ''}</div>`;
}

/** Brings the current arena into view on the path. */
export function start() {
  requestAnimationFrame(() => {
    const box = document.querySelector('.path-scroll');
    const now = box?.querySelector('.now');
    if (now) box.scrollLeft = now.offsetLeft - (box.clientWidth - now.clientWidth) / 2;
  });
}

/** Seconds to answer each question of a quiz. */
const quizSeconds = 15;

function quiz() {
  const champion = currentChampion(player());
  const questions = championQuiz(player(), champion);
  const answers = [];
  let timer;
  let left = quizSeconds;
  let sent = false;
  /** Sends the answers once. A quiz left before its end counts the missing answers as wrong, so that it cannot be seen and played again. */
  const submit = () => { sent = true; return send({ type: 'arena-quiz', moves: questions.map((_, index) => answers[index] ?? '') }); };
  const stop = () => clearInterval(timer);
  const ask = () => {
    const { question, choices } = questions[answers.length];
    return `<div class="quiz"><p class="muted">Question ${answers.length + 1} sur ${questions.length}</p>${progressBar(answers.length, questions.length)}
      <p class="quiz-q">${esc(question)}</p><p class="quiz-time" aria-live="off"><span class="prog timer"><i style="width:100%"></i></span><code>${quizSeconds} s</code></p>
      <div class="quiz-choices">${choices.map((choice, index) => `<button type="button" class="btn-white" data-act="answer" data-id="${index}">${esc(choice)}</button>`).join('')}</div></div>`;
  };
  /** The question once answered: the right choice in green, a wrong one in red, then the next question. */
  const reveal = given => {
    const { question, choices, answer } = questions[answers.length - 1];
    const last = answers.length === questions.length;
    const verdict = given === answer ? `${icon('check', 18, '', 3)}Bonne réponse !` : given ? `${icon('x', 18, '', 3)}Raté. C’était ${esc(answer)}.` : `${icon('x', 18, '', 3)}Temps écoulé. C’était ${esc(answer)}.`;
    return `<div class="quiz"><p class="muted">Question ${answers.length} sur ${questions.length}</p>${progressBar(answers.length, questions.length)}
      <p class="quiz-q">${esc(question)}</p><div class="quiz-choices">${choices.map(choice => `<button type="button" class="btn-white ${choice === answer ? 'right' : choice === given ? 'wrong' : ''}" disabled>${esc(choice)}</button>`).join('')}</div>
      <p class="quiz-verdict ${given === answer ? 'ok' : 'ko'}" role="status">${verdict}</p>
      <button type="button" class="btn-green-sm" data-act="next">${last ? 'Voir le résultat' : 'Question suivante'}</button></div>`;
  };
  const correction = right => `<div class="quiz"><p class="quiz-q">${right >= champion.pass ? 'Quiz réussi !' : 'Quiz raté.'} ${right} sur ${questions.length}.</p>
    <p>${right >= champion.pass ? '' : 'De nouvelles questions arrivent à minuit, heure UTC. Ta mission de cartes continue.'}</p>
    ${quizSummary(questions, answers)}
    <button type="button" class="btn-green-sm" data-act="close">Revenir à l’arène</button></div>`;
  const pick = given => {
    if (answers.length === questions.length) return;
    stop();
    answers.push(given);
    draw(reveal(given));
    dialog.querySelector('[data-act="next"]')?.focus();
  };
  /** Counts down the seconds of the question on screen; at zero the question is lost. */
  const tick = () => {
    stop();
    left = quizSeconds;
    timer = setInterval(() => {
      left--;
      const bar = dialog.querySelector('.quiz-time');
      if (bar) { bar.querySelector('i').style.width = `${(left / quizSeconds) * 100}%`; bar.querySelector('code').textContent = `${left} s`; bar.classList.toggle('late', left <= 5); }
      if (left <= 0) pick('');
    }, 1000);
  };
  const { draw, dialog } = openDialog({
    title: `Le quiz de ${champion.event}`, body: ask(), onClose() { stop(); if (!sent) submit(); }, actions: {
      answer({ dataset: { id } }) { pick(questions[answers.length].choices[id]); },
      async next() {
        if (answers.length < questions.length) { draw(ask()); dialog.querySelector('.quiz-choices button').focus(); tick(); return; }
        if (sent) return;
        const data = await submit();
        if (data) draw(correction(Number(data.result[1]))); else dialog.close();
      },
    },
  });
  tick();
}

export const inputs = { pin: () => setPinned(!pinned()), ...rumbleInputs };
export const actions = {
  ...rumbleActions,
  ...secretActions,
  cash() {
    const { dialog } = openDialog({
      title: 'Encaisser la mallette', body: '<p>La mission en cours est validée tout de suite. La mallette ne sert qu’une seule fois.</p><button type="button" class="btn-green-sm" data-act="yes">Encaisser maintenant</button>',
      actions: { yes: () => { dialog.close(); send({ type: 'arena-case' }, 'Mallette encaissée : mission validée !'); } },
    });
  },
  quiz,
  enter: () => send({ type: 'arena-start' }, 'Ta mission commence. Ouvre des boosters !'),
  reroll({ dataset: { id } }) {
    const free = roadOf(player()).freeRoll !== player().daily.date;
    const { dialog } = openDialog({
      title: 'Changer de mission', body: `<p>Tu repars de zéro avec une autre mission, et celle-ci ne reviendra plus. ${free ? 'Ce changement est gratuit.' : `Ce changement coûte ${rerollPrice} pièces.`}</p><button type="button" class="btn-green-sm" data-act="yes">Changer de mission</button>`,
      actions: { yes: () => { dialog.close(); send({ type: 'arena-reroll', id }, 'Nouvelle mission.'); } },
    });
  },
  async badge() {
    const champion = currentChampion(player());
    const route = routes[champion.route];
    const prize = badgePrize(player(), champion);
    const data = await send({ type: 'arena-badge' });
    if (!data) return;
    const final = Boolean(champion.master);
    const last = !final && routeBadges(player(), route) === route.arenas.length;
    const next = final ? currentRoute(player()) : undefined;
    if (next) shownYear = next.year;
    openDialog({
      title: final ? 'Nouveau champion !' : `Badge ${champion.badge}`, body: `<div class="badge-won">${final ? belt(true, 300, route.wrestlemania) : badge(champion, true, 170)}<p class="quiz-q">Tu as battu ${esc(champion.name)}.</p><p>+${prize} d’énergie bonus. ${final ? `La ceinture est dans ta vitrine, et tu gagnes le titre « ${esc(beltTitle(route))} ».${next ? ` La route de ${esc(next.wrestlemania)} s’ouvre.` : ''}` : last ? `Le Conseil de ${esc(route.wrestlemania)} t’attend.` : 'Elle sert quand ta réserve normale est vide.'}</p>
        <button type="button" class="btn-green-sm" data-act="close">${final ? 'Continuer' : last ? 'Voir le Conseil' : 'Voir la prochaine arène'}</button></div>`, onClose: start,
    });
  },
  road({ dataset: { id } }, draw) { shownYear = Number(id); draw(); start(); },
  eligible({ dataset: { id } }) {
    const active = activeMission(player());
    if (active.slot !== id) { toast('Cette mission n’est plus en cours.', true); return; }
    openDialog({
      title: 'Cartes qui comptent', cls: 'wide', body: active.mission.map(part => {
        const cards = book.cards.filter(part.match);
        const shown = cards.slice(0, 60);
        return `<h3 class="el-title">${part.need} ${esc(part.label)}</h3><p class="muted">${cards.length} cartes possibles${cards.length > shown.length ? `, voici les ${shown.length} premières` : ''}. Les doubles comptent.</p>
          <div class="reveal-grid small">${shown.map(card => cardFace(card.id, { count: owned(card.id), missing: !owned(card.id) })).join('')}</div>`;
      }).join(''),
    });
  },
};
