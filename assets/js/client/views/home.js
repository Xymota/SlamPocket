import { compareReveal, editionOdds, hasStars, ordinaryWeight, premiumCost, slotChances, slotOdds } from '../../catalog.js';
import { energyInterval, maxEnergy, maxPacks, quests, totalEnergy } from '../../game.js';
import { arcadeClaim, openGames } from '../../arcade.js';
import { book } from '../api.js';
import { cardFace, cardInfo, cardTitle, editionColor, holdNews, openDialog, owned, rarityTag, releaseNews, send, state } from '../core.js';
import { battery, boosterPhoto, coin, countdown, editionPicture, esc, icon, setLogo } from '../markup.js';
import { pinnedMission } from '../missions.js';
import { noSpoiler, pinned } from '../preferences.js';
import { play, soundOn, toggleSound } from '../sound.js';

const editionKey = 'slampocket-edition';
// The last booster shown is kept in this browser, whether it comes from the list or from a link such as « Viser… ».
const linked = new URLSearchParams(location.search).get('edition');
if (book.editions.some(edition => edition.id === linked)) localStorage.setItem(editionKey, linked);
// Once read, the link leaves the address: a reload must not undo a later choice.
if (linked !== null) history.replaceState(null, '', location.pathname);
let chosen = localStorage.getItem(editionKey);
let packs = 1;
let opening = false;

const current = () => book.editions.find(edition => edition.id === chosen) ?? book.editions[0];
const cardsOf = edition => book.byEdition.get(edition.id);
const affordable = edition => Math.min(maxPacks, Math.floor(totalEnergy(state.game.player) / edition.energyCost));
const progress = edition => `${cardsOf(edition).filter(card => owned(card.id)).length}/${cardsOf(edition).length} cartes`;

const emblem = `<svg class="pack-emblem" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" fill="#ffd34d" stroke="#102033" stroke-width="5"/><circle cx="60" cy="60" r="38" fill="none" stroke="#102033" stroke-width="3" stroke-dasharray="5 6"/><path d="M60 26l9.5 20.5 22.500 2.600-16.700 15.300 4.500 22.200L60 75.500 40.200 86.600l4.500-22.200L28 49.100l22.500-2.600z" fill="#fff" stroke="#102033" stroke-width="4" stroke-linejoin="round"/></svg>`;

const packPhoto = edition => boosterPhoto(edition)
  ? `<img class="pack-photo" src="${boosterPhoto(edition)}" alt="" draggable="false">`
  : '';

function pack(edition) {
  const photo = packPhoto(edition);
  if (photo) {
    return `<div class="pack-wrap pack-wrap-photo"><button type="button" class="pack" data-act="open" aria-label="Ouvrir un booster ${esc(edition.name)}">${photo}</button></div>`;
  }
  return `<div class="pack-wrap" style="--red:${editionColor(edition.id)}"><button type="button" class="pack" data-act="open" aria-label="Ouvrir un booster ${esc(edition.name)}">
    <span class="pack-back b3"></span><span class="pack-back b2"></span><span class="pack-back b1"></span>
    <span class="pack-front"><span class="pack-frame"></span>${emblem}</span>
    <span class="pack-label"><span class="pack-label-window">${setLogo(edition.name, 150, 44)}</span>
      <span class="pack-label-row"><span>${edition.packSize} CARTES</span><span>SLAMPOCKET</span></span><span class="pack-barcode"></span></span>
  </button></div>`;
}

function energy(compact) {
  const { player } = state.game;
  const bonus = totalEnergy(player) - player.energy;
  const full = player.energy >= maxEnergy;
  const next = player.tick + energyInterval;
  const end = next + (maxEnergy - player.energy - 1) * energyInterval;
  const bars = Array.from({ length: maxEnergy }, (_, index) => `<span class="bar ${index < player.energy ? 'full' : ''}"></span>`).join('');
  return `<p class="en-top">${compact ? '' : battery(28)}<span class="en-big">${player.energy}</span><span class="en-of">/ ${maxEnergy} d'énergie${bonus ? ` <b>+ ${bonus} bonus</b>` : ''}</span>
      ${compact ? `<button type="button" class="btn-plus" data-act="recharge" aria-label="Recharger">${icon('plus', 14, '', 3)}</button>`
    : `<button type="button" class="btn-buy" data-act="recharge">${icon('plus', 14, '', 3)}Recharger</button>`}
      <span class="en-next">${full ? 'Réserve pleine' : '+1 dans ' + countdown(next)}</span></p>
    <div class="ebars">${bars}</div>
    <p class="en-full">${full ? 'Ouvre un booster pour relancer la recharge' : `Pleine à <b>${new Date(end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b>`}</p>`;
}

function daily() {
  const { player } = state.game;
  const done = quests.filter(quest => player.daily.claimed.includes(quest.id)).length;
  const played = openGames.filter(id => Object.hasOwn(player.claims, arcadeClaim(id, player.daily.date))).length;
  return `<div class="event-card card-hard">
    <p class="ev-title"><span class="zap-badge">${icon('zap', 16)}</span><strong>Programme du jour</strong><span>encore ${countdown(Date.parse(player.daily.date + 'T00:00:00Z') + 86_400_000)}</span></p>
    <p class="ev-line"><a class="ul-link" href="objectifs">${done}/${quests.length} quêtes récupérées</a> &nbsp; <a class="ul-link" href="jeux">${played}/${openGames.length} jeux joués</a></p>
    <p class="ev-muted">Les quêtes et les jeux rapportent des pièces, qui rechargent ton énergie.</p>
  </div>`;
}

function controls(edition) {
  const most = affordable(edition);
  packs = Math.max(1, Math.min(packs, most || 1));
  return `<div class="open-row">
      <button type="button" class="btn-open" data-act="open" ${most ? '' : 'disabled'}>Ouvrir${packs > 1 ? ' ' + packs : ''} <kbd>Espace</kbd></button>
      <button type="button" class="btn-all" data-act="openAll" ${most > 1 ? '' : 'disabled'}>Tout ouvrir (${most})</button>
    </div>
    ${most ? '' : `<p class="ev-muted">Il te faut ${edition.energyCost} d'énergie. Attends la recharge, ou achète-la avec tes pièces.</p>`}
    <label class="pack-count">Boosters à ouvrir <select data-input="packs" class="pill-select">${Array.from({ length: Math.max(1, most) }, (_, index) => `<option ${index + 1 === packs ? 'selected' : ''}>${index + 1}</option>`).join('')}</select></label>`;
}

export function render() {
  const edition = current();
  const mission = pinned() ? pinnedMission() : '';
  const sound = icon(soundOn() ? 'volume-2' : 'volume-x', 16);
  return `<div class="home">
  <h1 class="h-home">Ouvre un <span class="rainbow">booster</span>.</h1>
  <div class="home-desk"><div class="home-left">
      <button type="button" class="set-pick card-hard" data-act="pick">${editionPicture(edition, 112, 56)}
        <span class="sp-txt"><strong>${esc(edition.name)}</strong><span>${edition.packSize} cartes · ${edition.energyCost} d'énergie</span><code>${progress(edition)}</code></span>
        <span class="chip-soft">${icon('arrow-left-right', 16)}Changer</span></button>
      ${daily()}${controls(edition)}${mission}
      <div class="ulinks"><button type="button" data-act="rates">Contenu et taux de ce booster</button><a href="collection?edition=${edition.id}">Voir les cartes</a></div>
      <button type="button" class="mute-pill" data-act="sound">${sound}${soundOn() ? 'Sons activés' : 'Sons coupés'}</button>
      <div class="energy">${energy(false)}</div>
    </div><div class="home-right">${pack(edition)}<p class="pack-cue" aria-hidden="true">Clique sur le booster ou appuie sur <kbd>Espace</kbd></p></div></div>
  <div class="home-mob">
    <div class="mob-stage"><button type="button" class="mute-round" data-act="sound" aria-label="${soundOn() ? 'Couper les sons' : 'Activer les sons'}">${sound}</button><div class="pack-mini">${pack(edition)}</div></div>
    <div class="mob-col">
      <section class="booster-box card-hard" aria-label="Booster">
        <div class="bb-head">${editionPicture(edition, 64, 32)}
          <div class="bb-name"><strong>${esc(edition.name)}</strong><span><code><a href="collection?edition=${edition.id}">${progress(edition)}</a></code> · <button type="button" data-act="rates">Taux</button></span></div>
          <button type="button" class="round-soft" data-act="pick" aria-label="Changer de booster">${icon('arrow-left-right', 16)}</button></div>
        <div class="bb-energy">${energy(true)}</div>${controls(edition)}
      </section>${mission}${daily()}
    </div></div></div>`;
}

async function open(count) {
  const edition = current();
  if (opening || !affordable(edition) || document.querySelector('dialog[open]')) return;
  opening = true;
  const known = new Set(Object.keys(state.game.player.cards));
  // Quests and counters wait for the end of the opening.
  holdNews();
  const data = await send({ type: 'open', edition: edition.id, packs: count });
  opening = false;
  if (!data) { releaseNews(); return; }
  const cards = data.result.map(id => { const fresh = !known.has(id); known.add(id); return { id, fresh }; });
  // Common cards in front, the rarest ones at the back of the stack.
  reveal(edition, count, cards.sort((a, b) => compareReveal(cardInfo(a.id), cardInfo(b.id))));
}

const swipeDistance = 60;
const still = matchMedia('(prefers-reduced-motion: reduce)');

/** Tear the boosters, slide their cards away one by one, then show everything that was drawn. */
function reveal(edition, count, cards) {
  let step = 'tear';
  let top = 0;
  let drag;
  let dragged = false;
  const hide = noSpoiler();
  const title = edition.name + (count > 1 ? ` · ${count} boosters` : '');

  function stack() {
    const left = cards.length - top;
    const { id, fresh } = cards[top];
    const card = cardInfo(id);
    const below = cards[top + 1];
    // The card below is already in place, so it shows while the top one slides.
    const under = below ? `<span class="stack-card" aria-hidden="true">${hide ? '<span class="stack-dark"></span>' : cardFace(below.id, { fresh: below.fresh })}</span>` : '';
    const edges = Array.from({ length: Math.min(6, left - 1) }, (_, depth, deepest = Math.min(6, left - 1)) => `<span class="stack-edge" style="--d:${deepest - depth}"></span>`).join('');
    return `<div class="stack-stage"><div class="stack ${card.level >= 3 ? 'glow g' + card.level : ''}">${edges}${under}
        <button type="button" class="stack-card stack-top ${hide && top ? 'unveil' : ''}" data-act="next" aria-label="${esc(`${cardTitle(id)}, ${card.rate ? card.series + (card.stars ? `, ${card.stars} étoile${card.stars > 1 ? 's' : ''}` : '') : card.rarity}. Carte ${top + 1} sur ${cards.length}, passer à la suite`)}">${cardFace(id, { fresh })}</button></div>
      <p class="stack-info">${rarityTag(card)}<b>${top + 1}/${cards.length}</b></p></div>
      <div class="modal-foot"><button type="button" class="btn-white" data-act="showAll">Tout révéler</button></div>`;
  }

  function body() {
    if (step === 'tear') {
      const photo = packPhoto(edition);
      return `<div class="tear-stage"><button type="button" class="tear${photo ? ' tear-photo' : ''}" data-act="next" style="--red:${editionColor(edition.id)}" aria-label="Déchirer ${count > 1 ? `les ${count} boosters` : 'le booster'}">${photo || `<span class="pack-front"><span class="pack-frame"></span>${emblem}</span>`}${count > 1 ? `<span class="tear-count">×${count}</span>` : ''}</button></div>`;
    }
    if (step === 'stack') return stack();
    const fresh = cards.filter(card => card.fresh).length;
    const best = count > 1 ? [...cards].reverse() : cards;
    return `<p>${cards.length} cartes, dont <b>${fresh}</b> nouvelle${fresh > 1 ? 's' : ''}.</p>
      <div class="reveal-grid ${count > 1 ? 'small' : ''}" style="--cols:${cards.length % 3 ? Math.min(cards.length, cards.length > 5 ? 4 : 5) : 3}">${best.map(card => cardFace(card.id, { fresh: card.fresh })).join('')}</div>
      <div class="modal-foot"><button type="button" class="btn-open" data-act="next">Terminer</button></div>`;
  }
  function redraw() {
    view.dialog.classList.toggle('opening-stage', step !== 'summary');
    view.draw(body());
    view.dialog.querySelector('[data-act="next"]').focus({ preventScroll: true });
  }
  function chime() {
    play(cardInfo(cards[top].id).level >= 3 ? 'rare' : cards[top].fresh ? 'fresh' : 'flip');
  }
  /** Moves to the next card while the current one flies away. */
  function slide(x = 1, y = 0) {
    const card = view.dialog.querySelector('.stack-top');
    const ghost = document.createElement('span');
    ghost.className = 'stack-card stack-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.innerHTML = card.innerHTML;
    const from = card.style.transform || 'none';
    if (top + 1 < cards.length) { top++; chime(); } else step = 'summary';
    redraw();
    const box = view.dialog.querySelector('.stack');
    if (!box || still.matches) return;
    box.append(ghost);
    const length = Math.hypot(x, y) || 1;
    ghost.animate([{ transform: from }, { transform: `translate(${x / length * 640}px, ${y / length * 640}px) rotate(${x / length * 22}deg)`, opacity: 0 }], { duration: 320, easing: 'ease-out' })
      .finished.then(() => ghost.remove(), () => ghost.remove());
  }
  function next() {
    if (step === 'stack') {
      if (!dragged) slide();
      return;
    }
    if (step === 'summary') { view.dialog.close(); return; }
    step = 'stack';
    play('tear');
    redraw();
  }
  const view = openDialog({
    title, body: body(), cls: 'booster-reveal opening-stage', onClose: releaseNews, actions: {
      next,
      showAll() { step = 'summary'; redraw(); },
    },
  });
  const { dialog } = view;
  dialog.addEventListener('pointerdown', event => {
    const card = event.target.closest('.stack-top');
    dragged = false;
    if (!card || event.button || !event.isPrimary) return;
    drag = { card, id: event.pointerId, x: event.clientX, y: event.clientY };
    card.setPointerCapture(event.pointerId);
  });
  dialog.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (!dragged && Math.hypot(x, y) < 8) return;
    dragged = true;
    drag.card.classList.add('held');
    drag.card.style.transform = `translate(${x}px, ${y}px) rotate(${x / 18}deg)`;
  });
  const release = event => {
    if (drag?.id !== event.pointerId) return;
    const { card, x, y } = drag;
    drag = undefined;
    card.classList.remove('held');
    const dx = event.clientX - x;
    const dy = event.clientY - y;
    if (dragged && event.type === 'pointerup' && Math.hypot(dx, dy) >= swipeDistance) slide(dx, dy);
    else card.style.transform = '';
    // The click that follows a drag is ignored, the next one is not.
    setTimeout(() => { dragged = false; });
  };
  dialog.addEventListener('pointerup', release);
  dialog.addEventListener('pointercancel', release);
  dialog.querySelector('[data-act="next"]').focus();
}

const percent = value => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
const oddsList = rows => `<ul class="plain-list">${rows.map(([label, weight]) => `<li><span>${label}</span><b>${percent(weight)}</b></li>`).join('')}</ul>`;
/** Editions with stars: the category first, then the stars. */
function starRates(edition) {
  const last = edition.packSize - 1;
  const bySeries = slot => [...Map.groupBy(slotChances(slot, edition, cardsOf(edition)), ([card]) => card.series)]
    .map(([series, list]) => [series, list.reduce((sum, [, chance]) => sum + chance, 0)]);
  const surprise = bySeries(last);
  const ordinary = surprise.filter(([series]) => ordinaryWeight(edition, series)).reduce((sum, [, chance]) => sum + chance, 0);
  return `<p>${edition.packSize} cartes différentes par booster, ${edition.energyCost} d'énergie.</p>
    ${edition.special ? `<h3 class="odds-title">Une carte spéciale, toujours</h3>${oddsList(bySeries(0))}` : ''}
    <h3 class="odds-title">${edition.special ? last - 1 : last} cartes classiques</h3>${oddsList(bySeries(1))}
    <h3 class="odds-title">Une carte surprise</h3>${oddsList([['Une carte classique', ordinary], ...surprise.filter(([series]) => !ordinaryWeight(edition, series))])}
    <p class="muted">Dans une catégorie, une carte 1 étoile tombe 5 fois plus souvent qu’une carte 5 étoiles ou plus. Ouvre une carte de ta collection pour voir sa chance exacte.</p>`;
}
function rates(edition) {
  if (hasStars(cardsOf(edition))) return starRates(edition);
  const size = edition.packSize;
  const slots = [[0, `${size - 2} cartes de base`], [size - 2, 'Une carte améliorée'], [size - 1, edition.energyCost >= premiumCost ? 'Une carte chance, toujours Rare ou mieux' : 'Une carte chance']];
  return `<p>${size} cartes différentes par booster, ${edition.energyCost} d'énergie.</p>${slots.map(([slot, label]) => `<h3 class="odds-title">${label}</h3>
    <ul class="plain-list">${editionOdds(cardsOf(edition), slotOdds(slot, edition)).map(([rarity, weight]) => `<li><span>${rarity}</span><b>${percent(weight)}</b></li>`).join('')}</ul>`).join('')}
    <p class="muted">Quand une rareté n’existe pas dans l’édition, sa chance passe au niveau inférieur. À l’ouverture, les cartes sont rangées de la plus commune à la plus rare.</p>`;
}

export const actions = {
  open: () => open(packs),
  openAll: () => open(affordable(current())),
  rates: () => openDialog({ title: 'Contenu et taux · ' + current().name, body: rates(current()) }),
  sound: (_, draw) => { toggleSound(); draw(); },
  pick(_, draw) {
    const { dialog } = openDialog({
      title: 'Choisis ton booster',
      body: `<div class="pick-list">${book.editions.map(edition => `<button type="button" class="set-pick card-hard" data-act="choose" data-id="${edition.id}">${editionPicture(edition, 112, 56)}<span class="sp-txt"><strong>${esc(edition.name)}</strong><span>${edition.packSize} cartes par booster</span><code>${progress(edition)}</code></span><span class="pill-cost">${battery(14)}${edition.energyCost}</span></button>`).join('')}</div>`,
      actions: {
        choose(button) {
          chosen = button.dataset.id;
          localStorage.setItem(editionKey, chosen);
          packs = 1;
          dialog.close();
          draw();
        },
      },
    });
  },
  recharge() {
    const { player } = state.game;
    const problem = player.energy > maxEnergy - 2 ? 'Ta réserve est presque pleine : il faut deux places libres.'
      : player.coins < 25 ? 'Il te faut 25 pièces. Les quêtes et les jeux en rapportent.' : '';
    const { dialog } = openDialog({
      title: 'Recharger',
      body: `<p>25 ${coin(16)} contre 2 d'énergie. Tu as ${player.coins} pièces.</p>${problem ? `<p class="muted">${problem}</p>` : ''}
        <div class="modal-foot"><button type="button" class="btn-open" data-act="buy" ${problem ? 'disabled' : ''}>Recharger</button></div>`,
      actions: { buy: () => { dialog.close(); send({ type: 'recharge' }, '+2 d’énergie.'); } },
    });
  },
};
export const inputs = { packs(value, draw) { packs = Number(value); draw(); } };

export function start() {
  document.addEventListener('keydown', event => {
    if (event.code !== 'Space' || event.repeat || event.target.closest('input, select, button, a, dialog')) return;
    event.preventDefault();
    actions.open();
  });
}
