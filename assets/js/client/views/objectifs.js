import { quests } from '../../game.js';
import { cena, champions } from '../../champions.js';
import { hasBadge, routeBadges, routes } from '../../road.js';
import { allGoals, cardFace, cardInfo, editionOf, openDialog, owned, send, starMarks, state } from '../core.js';
import { coin, countdown, esc, icon, progressBar, reward, setLogo } from '../markup.js';

let tab = new URLSearchParams(location.search).get('vue') === 'medailles' ? 'medailles' : 'quetes';
let shown = 24;
const links = { open: ['./', 'Ouvrir des boosters'], recycle: ['collection?vue=doublons', 'Voir mes doublons'], arcade: ['jeux', 'Aller aux mini-jeux'] };
const icons = { open: 'package', recycle: 'recycle', arcade: 'target' };

function quest({ id, label, goal, reward: coins }) {
  const { daily } = state.game.player;
  const have = Math.min(daily.counts[id] ?? 0, goal);
  const done = have >= goal;
  const action = daily.claimed.includes(id) ? `<span class="q-got">${icon('check', 16)}Récupérée</span>`
    : done ? `<button type="button" class="btn-green-sm" data-act="quest" data-id="${id}">Récupérer</button>`
      : `<a class="ul-link" href="${links[id][0]}">${links[id][1]}</a>`;
  return `<div class="quest"><div class="q-head"><span class="q-ic ${done ? 'ok' : ''}">${icon(done ? 'check' : icons[id], 20)}</span><p>${esc(label)}</p></div>
    <div class="q-prog">${progressBar(have, goal, done ? 'solid' : '')}<code>${have}/${goal}</code></div>
    <div class="q-foot"><span class="rwd-c">${coin(16)}<code>${coins}</code></span>${action}</div></div>`;
}

function goalCard(goal) {
  const target = `collection?edition=${goal.edition}${goal.series ? '&serie=' + encodeURIComponent(goal.series) : ''}`;
  const end = goal.claimed ? `<span class="ok-dot">${icon('check', 14, '', 3)}</span>`
    : goal.done ? `<button type="button" class="btn-green-sm" data-act="goal" data-id="${goal.id}">Récupérer ${goal.reward}</button>` : reward(goal.reward);
  return `<div class="near-card"><a class="nc-link" href="${target}">${setLogo(goal.title, 80, 40)}<span class="nc-mid"><span class="nc-name">${esc(goal.title)}</span>${goal.series ? `<span class="nc-ed">${esc(editionOf(goal.edition).name)}</span>` : ''}
    <span class="nc-bar">${progressBar(goal.have, goal.need, goal.done ? 'solid' : '')}<code>${goal.have}/${goal.need}</code></span></span></a>${end}</div>`;
}

/** One exploit for each Limited Edition: the badge, then the cards. */
function exploitCard(goal) {
  const champion = [...champions, cena].find(({ id }) => id === goal.badge) ?? { badge: goal.title };
  const line = (done, html) => `<li class="${done ? 'ok' : ''}">${icon(done ? 'check' : 'x', 14, '', 3)}<span>${html}</span></li>`;
  const end = goal.claimed ? `<span class="q-got">${icon('check', 16)}Récupérée</span>`
    : goal.done ? `<button type="button" class="btn-green-sm" data-act="exploit" data-id="${goal.id}">Prendre la carte</button>` : `<code>${goal.have}/${goal.need}</code>`;
  return `<article class="exploit"><button type="button" class="card-btn" data-card="${esc(goal.gift)}">${cardFace(goal.gift, { missing: !owned(goal.gift) })}</button>
    <div><h3>${esc(goal.title)}</h3><p>${esc(goal.text)}</p><ul>${line(hasBadge(state.game.player, champion), `Badge ${esc(champion.badge)}`)}${goal.cards.map(id => { const card = cardInfo(id); return line(owned(id) > 0, `${esc(card.name)}, ${esc(card.series)} ${starMarks(card)}`); }).join('')}</ul>${end}</div></article>`;
}
const exploits = () => {
  const list = allGoals().filter(goal => goal.kind === 'exploit');
  if (!list.length) return '';
  return `<section class="obj-sec"><div class="sec-head"><h2>Exploits Limited Edition</h2><p class="muted-sm">Une seule fois chacun</p></div>
    <p class="coll-txt">Les Limited Edition tombent très rarement dans les boosters. Un exploit te donne la carte à coup sûr. Seules les cartes de l’édition indiquée comptent.</p>
    ${[...Map.groupBy(list, goal => goal.edition)].map(([edition, goals]) => `<div class="sec-head"><h3>${esc(editionOf(edition).name)}</h3></div><div class="exploits">${goals.map(exploitCard).join('')}</div>`).join('')}</section>`;
};

function medals() {
  const { player } = state.game;
  const unique = Object.keys(player.cards).filter(id => owned(id)).length;
  const badges = routes.reduce((sum, route) => sum + routeBadges(player, route), 0);
  const lines = [
    ['package', 'Boosters ouverts', player.opened, [1, 10, 50, 100, 250]], ['layers', 'Cartes différentes', unique, [10, 50, 200, 1000, 3000]],
    ['recycle', 'Doublons recyclés', player.recycled, [1, 10, 50, 100]], ['gamepad-2', 'Jeux gagnés', player.wins, [1, 3, 10, 30, 100]],
    ['trophy', 'Badges d’arène', badges, [1, 5, 13, 50, 100]],
  ];
  return `<div class="near-grid">${lines.map(([name, label, value, steps]) => {
    const reached = steps.filter(step => value >= step).length;
    const next = steps[reached] ?? steps.at(-1);
    return `<div class="near-card"><span class="q-ic ${reached ? 'ok' : ''}">${icon(name, 20)}</span><span class="nc-mid"><span class="nc-name">${label}</span>
      <span class="nc-bar">${progressBar(value, next)}<code>${value}/${next}</code></span><span class="medals">${steps.map((step, index) => `<i class="${index < reached ? 'on' : ''}" title="Palier ${step}">${icon('medal', 18)}${step}</i>`).join('')}</span></span></div>`;
  }).join('')}</div>`;
}

/** Small hidden challenges: a sentence, then a name once they are done. */
function challenges() {
  const list = allGoals().filter(goal => goal.kind === 'challenge');
  return `<div class="sec-head chal-head"><h2>Défis cachés</h2><p class="muted-sm">${list.filter(goal => goal.done).length} sur ${list.length}</p></div>
    <div class="near-grid">${list.map(goal => `<div class="near-card"><span class="q-ic ${goal.done ? 'ok' : ''}">${goal.done ? icon('sparkles', 20) : '?'}</span><span class="nc-mid"><span class="nc-name">${goal.done ? esc(goal.title) : '???'}</span><span class="nc-ed">${esc(goal.text)}</span></span>
      ${goal.claimed ? `<span class="ok-dot">${icon('check', 14, '', 3)}</span>` : goal.done ? `<button type="button" class="btn-green-sm" data-act="goal" data-id="${goal.id}">Récupérer ${goal.reward}</button>` : reward(goal.reward)}</div>`).join('')}</div>`;
}

function questsAndGoals() {
  const { player } = state.game;
  const list = allGoals().filter(goal => ['series', 'edition'].includes(goal.kind));
  const rank = goal => (goal.claimed ? 2 : goal.done ? -1 : 1 - goal.have / goal.need);
  const reached = list.filter(goal => goal.claimed);
  return `<section class="obj-sec"><div class="sec-head"><h2>Quêtes du jour</h2><p class="muted-sm">Nouvelles quêtes dans ${countdown(Date.parse(player.daily.date + 'T00:00:00Z') + 86_400_000)}</p></div>
      <div class="quests">${quests.map(quest).join('')}</div></section>
    ${exploits()}
    <section class="obj-sec coll"><div class="sec-head"><h2>Collection</h2><p class="muted-sm stats"><span><b>${reached.length}</b> sur ${list.length}</span> <span class="rwd-c">${coin(16)}<code>${reached.reduce((sum, goal) => sum + goal.reward, 0)}</code></span></p></div>
      <p class="coll-txt">Réunis toutes les cartes d'une série ou d'une édition, puis récupère ses pièces. Chaque récompense se gagne une seule fois.</p>
      <div class="near-grid">${list.sort((a, b) => rank(a) - rank(b)).slice(0, shown).map(goalCard).join('')}</div>
      ${list.length > shown ? '<button type="button" class="btn-white more" data-act="more">Afficher plus d’objectifs</button>' : ''}</section>`;
}

export function render() {
  return `<div class="page-col"><h1 class="h-page">Objectifs</h1><p class="lead">Trois quêtes chaque jour, et une récompense pour chaque série complétée.</p>
    <div class="obj-tabs"><div class="seg" role="tablist">${[['quetes', 'Quêtes et collection'], ['medailles', 'Médailles']].map(([id, label]) => `<button type="button" role="tab" data-act="tab" data-id="${id}" class="${tab === id ? 'on' : ''}" aria-selected="${tab === id}">${label}</button>`).join('')}</div>
      <a class="btn-green-pill" href="tour">${icon('trophy', 16)}Badges : la route de WrestleMania${icon('arrow-right', 16)}</a></div>
    ${tab === 'medailles' ? `<section class="obj-sec">${medals()}${challenges()}</section>` : questsAndGoals()}</div>`;
}

export const actions = {
  more(_, draw) { shown += 24; draw(); },
  tab(button, draw) { tab = button.dataset.id; draw(); },
  quest: button => send({ type: 'claim', id: button.dataset.id }, 'Récompense récupérée.'),
  goal: button => send({ type: 'goal', id: button.dataset.id }, 'Récompense récupérée. Bravo !'),
  async exploit({ dataset: { id } }) {
    const data = await send({ type: 'goal', id });
    if (data) openDialog({ title: 'Limited Edition gagnée', body: `<div class="badge-won exploit-won">${cardFace(data.result[0], { fresh: true })}<button type="button" class="btn-green-sm" data-act="close">Continuer</button></div>` });
  },
};
