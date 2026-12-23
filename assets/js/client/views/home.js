import { boosterChances, compareReveal, editionOdds, hasStars, ordinaryWeight, premiumCost, rarities, slotChances, slotOdds } from '../../catalog.js';
import { dayEnd, energyInterval, energyPrices, energyShop, maxEnergy, maxPacks, quests, totalEnergy } from '../../game.js';
import { arcadeClaim, openGames } from '../../arcade.js';
import { maxBonus } from '../../road.js';
import { energyHelp, hour, number } from '../aide.js';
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
      <span class="pack-label-row"><span>${edition.packSize} CARTES</span><span>BOOSTERMANIA</span></span><span class="pack-barcode"></span></span>
  </button></div>`;
}

function energy(compact) {
  const { player } = state.game;
  const total = totalEnergy(player);
  const bonus = total - player.energy;
  const full = player.energy >= maxEnergy;
  const next = player.tick + energyInterval;
  const end = next + (maxEnergy - player.energy - 1) * energyInterval;
  // The segment that recharges fills up on its own until the next energy.
  const elapsed = Math.max(0, Math.min(energyInterval, Date.now() - player.tick));
  const charge = `<i style="width:${elapsed / energyInterval * 100}%;animation-duration:${energyInterval}ms;animation-delay:-${elapsed}ms"></i>`;
  const bars = Array.from({ length: maxEnergy }, (_, index) => `<span class="bar ${index < player.energy ? 'full' : index < total ? 'bonus' : 'lacking'}">${index === player.energy ? charge : ''}</span>`).join('');
  return `<p class="en-top">${compact ? '' : battery(28)}<span class="en-big">${total}</span><span class="en-of">/ ${maxEnergy} d'énergie</span>${bonus ? `<span class="en-bonus">dont ${bonus} en bonus</span>` : ''}
      ${compact ? `<button type="button" class="btn-plus" data-act="recharge" aria-label="Acheter de l’énergie">${icon('plus', 14, '', 3)}</button>`
    : `<button type="button" class="btn-buy" data-act="recharge">${icon('plus', 14, '', 3)}Acheter</button>`}
      <span class="en-next">${full ? 'Réserve pleine' : '+1 dans ' + countdown(next)}</span></p>
    <div class="ebars" role="img" aria-label="${player.energy} sur ${maxEnergy} dans la réserve${bonus ? `, ${bonus} en bonus` : ''}">${bars}</div>
    <div class="en-foot"><button type="button" class="ul-link" data-help="energie">Comment ça marche</button><p class="en-full">${full ? 'Ouvre un booster pour relancer la recharge' : `Pleine à <b>${hour(end)}</b>, dans ${countdown(end)}`}</p></div>`;
}

function daily() {
  const { player } = state.game;
  const done = quests.filter(quest => player.daily.claimed.includes(quest.id)).length;
  const played = openGames.filter(id => Object.hasOwn(player.claims, arcadeClaim(id, player.daily.date))).length;
  return `<div class="event-card card-hard">
    <p class="ev-title"><span class="zap-badge">${icon('zap', 16)}</span><strong>Programme du jour</strong><span>encore ${countdown(dayEnd(player))}</span></p>
    <p class="ev-line"><a class="ul-link" href="objectifs">${done}/${quests.length} quêtes récupérées</a> &nbsp; <a class="ul-link" href="jeux">${played}/${openGames.length} jeux joués</a></p>
    <p class="ev-muted">Les quêtes et les jeux rapportent des pièces, qui achètent de l’énergie bonus.</p>
  </div>`;
}

function controls(edition) {
  const most = affordable(edition);
  packs = Math.max(1, Math.min(packs, most || 1));
  const { player } = state.game;
  const missing = edition.energyCost - totalEnergy(player);
  return `<div class="open-row">
      <button type="button" class="btn-open" data-act="open" ${most ? '' : 'disabled'}>Ouvrir${packs > 1 ? ' ' + packs : ''} <span class="open-cost">−${packs * edition.energyCost}${battery(14)}</span></button>
      <button type="button" class="btn-all" data-act="openAll" ${most > 1 ? '' : 'disabled'}>Tout ouvrir (${most})</button>
    </div>
    ${most ? '' : `<p class="ev-muted">Il te manque ${missing} d'énergie. Tu pourras l’ouvrir dans ${countdown(player.tick + missing * energyInterval)}, ou plus tôt en achetant de l’énergie.</p>`}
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

const percent = value => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
/** « 1 booster sur 8 », easier to picture than a percentage. */
function frequency(chance) {
  if (chance >= 0.995) return 'chaque booster';
  if (chance >= 0.95) return 'presque chaque booster';
  if (chance > 2 / 3) return `${Math.round(chance * 10)} boosters sur 10`;
  const every = 1 / chance;
  return `1 booster sur ${every.toLocaleString('fr-FR', { maximumFractionDigits: every < 10 ? 1 : 0 })}`;
}
/** What each card of a booster can be: [how many, its name, its odds]. */
function contents(edition) {
  const cards = cardsOf(edition);
  const size = edition.packSize;
  if (!hasStars(cards)) {
    return [[size - 2, 'carte de base', 0], [1, 'carte améliorée', size - 2], [1, edition.energyCost >= premiumCost ? 'carte chance, toujours Rare ou mieux' : 'carte chance', size - 1]]
      .map(([count, label, slot]) => [count, label, editionOdds(cards, slotOdds(slot, edition))]);
  }
  const bySeries = slot => [...Map.groupBy(slotChances(slot, edition, cards), ([card]) => card.series)]
    .map(([series, list]) => [series, list.reduce((sum, [, chance]) => sum + chance, 0)]).sort((a, b) => b[1] - a[1]);
  const last = bySeries(size - 1);
  const ordinary = last.filter(([series]) => ordinaryWeight(edition, series)).reduce((sum, [, chance]) => sum + chance, 0);
  return [
    ...(edition.special ? [[1, 'carte spéciale', bySeries(0)]] : []),
    [size - (edition.special ? 2 : 1), 'carte classique', bySeries(1)],
    [1, 'carte surprise', [['Carte classique', ordinary], ...last.filter(([series]) => !ordinaryWeight(edition, series))]],
  ];
}
function rates(edition) {
  const cards = cardsOf(edition);
  const stars = hasStars(cards);
  const fresh = stars ? cards.reduce((sum, card) => sum + (owned(card.id) ? 0 : card.rate), 0) : undefined;
  const costs = book.editions.map(item => item.energyCost);
  return `<p><b>${edition.packSize} cartes</b> par booster, toutes différentes.</p>
    <div class="rate-tiles"><p><span>Coût</span><b>${edition.energyCost}</b> d'énergie</p>${stars ? `<p><span>Nouvelles pour toi</span><b>${fresh.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</b> en moyenne</p>` : ''}</div>
    <p class="muted rate-note">Plus une édition est ancienne, plus son booster coûte cher : de ${Math.min(...costs)} à ${Math.max(...costs)} d'énergie.</p>
    <ul class="rate-slots">${contents(edition).map(([count, label, odds]) => `<li><b>${count} × ${count > 1 ? label.replace(/^carte (\w+)/, 'cartes $1').replace('classique', 'classiques') : label}</b><span>${odds.map(([name, chance]) => `${esc(name)} ${percent(chance)}`).join(' · ')}</span></li>`).join('')}</ul>
    <h3 class="odds-title">Chance d'en avoir au moins une</h3>
    <ul class="rate-list">${boosterChances(edition, cards).reverse().map(({ rarity, count, chance }) => `<li><span class="rarity r${rarities.indexOf(rarity)}">${rarity}</span><span>${count} carte${count > 1 ? 's' : ''}</span><b>${frequency(chance)}</b></li>`).join('')}</ul>
    <p class="muted rate-note">${stars ? 'La couleur d’une carte indique sa rareté. Dans une catégorie, une carte 1 étoile tombe 5 fois plus souvent qu’une carte 5 étoiles ou plus. Ouvre une carte de ta collection pour voir sa chance exacte.'
    : 'Quand une rareté n’existe pas dans l’édition, sa chance passe au niveau inférieur.'} Ce sont les taux du jeu, pas ceux des vrais paquets.</p>
    ${energyHelp()}
    <div class="modal-foot"><button type="button" class="btn-white" data-act="close">Compris</button></div>`;
}

/** The energy sold today: what is bought, the next price, and what is missing to buy it. */
function shop() {
  const { player } = state.game;
  const { bought, price } = energyShop(player);
  const bonus = totalEnergy(player) - player.energy;
  const end = dayEnd(player);
  const first = energyPrices[0];
  const problem = price === undefined ? `<b>Tes ${energyPrices.length} achats du jour sont faits.</b> Les prix repartent de ${first} pièces dans ${countdown(end)}, à ${hour(end)}.`
    : bonus >= maxBonus ? `<b>Ton énergie bonus est au maximum.</b> Ouvre des boosters pour refaire de la place.`
      : player.coins < price ? `<b>Il te manque ${number(price - player.coins)} pièces.</b> Le coffre, les quêtes et les jeux du jour en rapportent.` : '';
  return `<p class="muted">Chaque achat ajoute 1 d'énergie bonus, même si ta réserve est pleine (${maxBonus} en bonus au plus). Le prix double à chaque achat de la journée, puis repart de ${first} pièces à ${hour(end)}.</p>
    <h3 class="shop-title">Tes achats du jour</h3>
    <ol class="shop-steps">${energyPrices.map((cost, index) => `<li class="${index < bought ? 'done' : index === bought ? 'next' : ''}">${index < bought ? icon('check', 14, '', 3) : ''}${number(cost)}${index < bought ? '<span class="sr-only"> pièces, acheté</span>' : ''}</li>`).join('')}</ol>
    <p>Tu as <b>${number(player.coins)}</b> ${coin(16)}${bonus ? ` et <b>${bonus}</b> d'énergie bonus` : ''}.</p>
    ${problem ? `<p class="shop-note">${problem}</p>` : ''}
    <div class="modal-foot">${price === undefined ? '' : `<button type="button" class="btn-open" data-act="buy" ${problem ? 'disabled' : ''}>Acheter 1 d'énergie pour ${number(price)} ${coin(18)}</button>`}<button type="button" class="btn-white" data-act="close">Fermer</button></div>`;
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
    const view = openDialog({
      title: 'Acheter de l’énergie', body: shop(), actions: {
        async buy() {
          if (!await send({ type: 'recharge' }, '+1 d’énergie bonus.')) return;
          view.draw(shop());
          view.dialog.querySelector('.modal-foot button:not(:disabled)').focus();
        },
      },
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
