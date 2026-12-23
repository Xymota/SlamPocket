import { rarities } from '../../catalog.js';
import { cena, champions } from '../../champions.js';
import { codes, testTools } from '../../codes.js';
import { backOf, backs, bannerOf, banners, chosenCards, rarestCards, showcaseOf, showcaseSize } from '../../profile.js';
import { backStep, hasBack } from '../../partner.js';
import { currentRoute, hasBadge, routeBadges, routeDone, routes } from '../../road.js';
import { formerSecrets, secretFace, secrets, secretsOf, secretWon, titlesOf } from '../../secrets.js';
import { allGoals, cardFace, cardInfo, editionOf, openDialog, owned, send, state, toast } from '../core.js';
import { sparringId } from '../../sparring.js';
import { book, isLocal } from '../api.js';
import { roadColor } from '../colors.js';
import { medalLines } from '../medals.js';
import { badge, belt, cardBack, coin, esc, icon } from '../markup.js';
import { chestClaim, chestReward } from '../../progress.js';
import { noSpoiler, setNoSpoiler } from '../preferences.js';
import { soundOn, toggleSound } from '../sound.js';

const tabs = [['profil', 'Profil'], ['dos', 'Dos de cartes'], ['reglages', 'Mon compte']];
/** Other pages link to a section of the settings, such as joueur#sauvegarde. */
const settingsHashes = ['#reglages', '#sauvegarde', '#tests'];
const asked = new URLSearchParams(location.search).get('vue');
let tab = settingsHashes.includes(location.hash) ? 'reglages' : tabs.some(([id]) => id === asked) ? asked : 'profil';

const setting = (name, on, label, help) => `<label class="setting"><span><b>${label}</b><span class="muted">${help}</span></span><input type="checkbox" role="switch" id="set-${name}" data-input="${name}" ${on ? 'checked' : ''}></label>`;

const tools = () => `<section class="obj-sec" id="tests"><div class="sec-head"><h2>Outils de test</h2><p class="muted-sm">Absents de la version finale</p></div><div class="settings card-hard">
      <form data-form="code" class="setting tool"><label for="code"><b>Entrer un code</b><span class="muted">Un code peut donner de l’énergie, des pièces ou des cartes.</span></label><span class="tool-do"><input id="code" data-keep type="text" name="code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="btn-green-sm">Valider</button></span></form>
      <div class="setting tool"><span><b>Réinitialiser ma progression</b><span class="muted">Tu recommences comme un nouveau joueur, avec le même pseudo.</span></span><button type="button" class="btn-white" data-act="reset">Réinitialiser</button></div></div></section>`;

// The game was called SlamPocket, then BoosterMania: its keys and the id in its save files keep the name slampocket, so older games still load.
const saveVersion = 1;
const saving = () => `<section class="obj-sec" id="sauvegarde"><div class="sec-head"><h2>Ma sauvegarde</h2></div><div class="settings card-hard">
      <div class="setting"><span><b>Exporter ma partie</b><span class="muted">Un fichier à garder, pour ne rien perdre ou pour continuer sur un autre appareil.</span></span><button type="button" class="btn-white" data-act="exportSave">${icon('download', 16)}Exporter</button></div>
      <div class="setting"><span><b>Importer une partie</b><span class="muted">Remplace la partie de ce navigateur par celle d’un fichier exporté.</span></span><label class="btn-white" for="save-file">${icon('upload', 16)}Importer</label><input id="save-file" class="save-file" type="file" accept=".json,application/json" data-input="importSave"></div></div></section>`;

/** Every key of the game kept by this browser. */
const savedKeys = () => Object.keys(localStorage).filter(key => key.startsWith('slampocket-'));

function exportSave() {
  const data = Object.fromEntries(savedKeys().map(key => [key, localStorage.getItem(key)]));
  const blob = new Blob([JSON.stringify({ game: 'slampocket', version: saveVersion, saved: new Date().toISOString(), data })], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `packdriver-${state.game.player.name.replace(/[^\w-]+/g, '_')}-${new Date().toISOString().slice(0, 10)}.json` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  toast('Partie exportée.');
}

async function importSave(file) {
  let save;
  try { save = JSON.parse(await file.text()); } catch { save = undefined; }
  const game = save?.data?.['slampocket-local-v3'];
  let valid = save?.game === 'slampocket' && typeof game === 'string';
  try { valid &&= Boolean(JSON.parse(game).players?.['local-player']); } catch { valid = false; }
  if (!valid || !Object.keys(save.data).every(key => key.startsWith('slampocket-') && typeof save.data[key] === 'string')) {
    toast('Ce fichier n’est pas une sauvegarde de Packdriver.', true);
    return;
  }
  const { dialog } = openDialog({
    title: 'Importer une partie',
    body: `<p>La partie de ce navigateur sera remplacée par celle du fichier.</p><p><b>Exporte-la d’abord si tu veux la garder.</b></p>
      <div class="reset-do"><button type="button" class="btn-white" data-act="close">Annuler</button><button type="button" class="btn-danger" data-act="yes">Remplacer</button></div>`,
    actions: {
      yes() {
        dialog.close();
        for (const key of savedKeys()) localStorage.removeItem(key);
        for (const [key, value] of Object.entries(save.data)) localStorage.setItem(key, value);
        location.href = 'joueur';
      },
    },
  });
}

/** What this browser remembers of the game. The choices of the player stay. */
function forgetGame() {
  const kept = ['slampocket-no-spoiler', 'slampocket-sound', 'slampocket-boosty', 'slampocket-local-v3'];
  for (const key of Object.keys(localStorage)) if (key.startsWith('slampocket-') && !kept.includes(key)) localStorage.removeItem(key);
}

/** The daily reward: open it once a day on the profile. */
function chest(player) {
  const opened = Object.hasOwn(player.claims, chestClaim(player.daily.date));
  return `<div class="wide-card chest"><span class="wc-ic green">${icon('gift', 20)}</span><div class="wc-txt"><p class="wc-t">Coffre du jour : ${chestReward} pièces</p><p>${opened ? 'Déjà ouvert. Reviens demain.' : 'Ta récompense quotidienne t’attend.'}</p></div>
    <button type="button" class="${opened ? 'btn-chest' : 'btn-green-sm'}" data-act="chest" ${opened ? 'disabled' : ''}>${opened ? 'Ouvert' : 'Ouvrir le coffre'}</button></div>`;
}

const number = value => value.toLocaleString('fr-FR');

/** The banner: the player's name on the big screen of the arena, next to the first cards of the showcase. */
function banner(player, show) {
  const worn = player.road?.title;
  const back = cardBack(backOf(player));
  const cards = [0, 1, 2].map(index => `<span class="fan-card">${show[index] ? cardFace(show[index]) : back}</span>`);
  return `<header class="titan banner-${bannerOf(player).id}"><div class="titan-text"><h1 class="h-page">${esc(player.name)}</h1>${worn ? `<p class="titan-title">${icon('crown', 18)}${esc(worn)}</p>` : ''}
      <p class="titan-info">${coin(18)} ${number(player.coins)} pièces · ${player.energy}/10 d'énergie${player.road?.bonus ? `, ${player.road.bonus} en bonus` : ''}</p></div>
    <div class="fan" aria-hidden="true">${cards.join('')}</div>
    <button type="button" class="btn-white titan-edit" data-act="banner">${icon('palette', 16)}Ma bannière</button></header>`;
}

function chooseBanner() {
  const { dialog } = openDialog({
    title: 'Ma bannière',
    body: `<p>Les cartes de la bannière sont les trois premières de ta vitrine.</p><div class="banner-list">${banners.map(({ id, name }) => `<button type="button" class="banner-pick banner-${id}" data-act="pick" data-id="${id}" aria-pressed="${id === bannerOf(state.game.player).id}">${name}${icon('check', 20, '', 3)}</button>`).join('')}</div>`,
    actions: { async pick({ dataset: { id } }) { if (await send({ type: 'profile-banner', id }, 'Bannière changée.')) dialog.close(); } },
  });
}

/** Picks the cards of the showcase, in order, among the cards the player has. */
function chooseCards() {
  const { player } = state.game;
  const mine = rarestCards(player, book);
  const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const names = new Map(mine.map(({ id, subject, series, edition }) => [id, fold(`${subject} ${series} ${editionOf(edition)?.name ?? ''}`)]));
  const most = 60;
  let picked = chosenCards(player);
  let term = '';
  const { dialog } = openDialog({
    title: 'Ma vitrine', cls: 'wide',
    body: `<p>Touche jusqu’à ${showcaseSize} cartes, dans l’ordre où tu veux les montrer. Les trois premières vont aussi sur ta bannière.</p>
      <label class="search-box">${icon('search', 16)}<input type="search" placeholder="Superstar, série ou édition…" aria-label="Chercher dans mes cartes"></label>
      <div class="pick-cards"></div><p class="muted pick-more"></p>
      <div class="modal-foot"><button type="button" class="btn-white" data-act="auto">Mes plus rares</button><button type="button" class="btn-open" data-act="save"></button></div>`,
    actions: {
      pick({ dataset: { id } }) {
        if (picked.includes(id)) picked = picked.filter(item => item !== id);
        else if (picked.length < showcaseSize) picked = [...picked, id];
        else toast(`Ta vitrine est pleine : retire une carte d’abord.`, true);
        mark();
      },
      auto: () => save([]),
      save: () => save(picked),
    },
  });
  const save = async cards => { if (await send({ type: 'profile-cards', moves: cards }, 'Vitrine changée.')) dialog.close(); };
  const mark = () => {
    for (const button of dialog.querySelectorAll('.pick-cards button')) {
      const place = picked.indexOf(button.dataset.id) + 1;
      button.setAttribute('aria-pressed', String(place > 0));
      button.querySelector('.pick-place').textContent = place || '';
    }
    const button = dialog.querySelector('[data-act="save"]');
    button.textContent = `Enregistrer (${picked.length}/${showcaseSize})`;
    button.disabled = !picked.length;
  };
  const list = () => {
    // The cards already picked come first, so that they can always be removed.
    const found = term ? mine.filter(({ id }) => names.get(id).includes(term)) : [...picked.map(id => ({ id })), ...mine.filter(({ id }) => !picked.includes(id))];
    dialog.querySelector('.pick-cards').innerHTML = found.slice(0, most).map(({ id }) => `<button type="button" data-act="pick" data-id="${esc(id)}" aria-label="${esc(cardInfo(id).name)}">${cardFace(id)}<b class="pick-place"></b></button>`).join('');
    dialog.querySelector('.pick-more').textContent = !found.length ? 'Aucune de tes cartes ne correspond.' : found.length > most ? `${number(found.length - most)} autres cartes : cherche un nom pour les trouver.` : '';
    mark();
  };
  dialog.querySelector('input').addEventListener('input', event => { term = fold(event.target.value.trim()); list(); });
  list();
}

function stats(player) {
  const { players } = state.game;
  const rivals = players.filter(entry => entry.id !== sparringId);
  const copies = Object.values(player.cards).reduce((sum, count) => sum + count, 0);
  const cards = Object.keys(player.cards).filter(id => owned(id));
  const full = book.editions.filter(edition => book.byEdition.get(edition.id).every(card => owned(card.id))).length;
  const lines = [['Cartes différentes', cards.length], ['Cartes possédées', copies], ['Boosters ouverts', player.opened], ['Éditions complètes', `${full}<i>/${book.editions.length}</i>`],
    ['Badges d’arène', routes.reduce((sum, route) => sum + routeBadges(player, route), 0)], ['Ceintures', routes.filter(route => routeDone(player, route)).length], ['Jeux gagnés', player.wins], ['Doublons recyclés', player.recycled],
    ...(isLocal() ? [] : [['Rang', `${rivals.findIndex(entry => entry.id === player.id) + 1}<i>/${rivals.length}</i>`]])];
  const byRarity = Map.groupBy(cards, id => cardInfo(id).level);
  return `<div class="stat-row">${lines.map(([label, value]) => `<div class="card-hard"><span>${label}</span><b>${typeof value === 'number' ? number(value) : value}</b></div>`).join('')}</div>
    <ul class="rarity-row" aria-label="Tes cartes par rareté">${rarities.map((name, index) => `<li><span class="rarity r${index}">${name}</span><b>${number(byRarity.get(index)?.length ?? 0)}</b></li>`).reverse().join('')}</ul>`;
}

function showcase(player, show) {
  const chosen = chosenCards(player).length > 0;
  return `<section class="obj-sec"><div class="sec-head"><h2>Vitrine</h2>${show.length ? `<button type="button" class="btn-white" data-act="showcase">${icon('pencil', 16)}Choisir mes cartes</button>` : ''}</div>
    ${show.length ? `${chosen ? '' : '<p class="muted vitrine-note">Tes cartes les plus rares, choisies automatiquement.</p>'}<div class="vitrine">${show.map(id => `<button type="button" class="card-btn" data-card="${esc(id)}">${cardFace(id)}</button>`).join('')}</div>`
    : '<p class="empty">Ta vitrine est vide. <a class="ul-link" href="./">Ouvre ton premier booster</a> pour la remplir.</p>'}</section>`;
}

/** The medals reached: the best step of each counter, then the hidden challenges. */
function medals(player) {
  const reached = medalLines(player).filter(line => line.reached);
  const secretsDone = allGoals().filter(goal => goal.kind === 'challenge' && goal.done);
  const one = (symbol, tier, title, text) => `<li><span class="medal-disc tier-${tier}">${icon(symbol, 34)}</span><b>${esc(title)}</b><span>${esc(text)}</span></li>`;
  const list = [
    ...reached.map(({ icon: symbol, label, steps, reached: tier }) => one(symbol, tier, label, `Palier ${number(steps[tier - 1])}`)),
    ...secretsDone.map(goal => one('sparkles', 'secret', goal.title, 'Défi caché')),
  ];
  return `<section class="obj-sec"><div class="sec-head"><h2>Médailles</h2><a class="ul-link" href="objectifs?vue=medailles">Voir les paliers</a></div>
    ${list.length ? `<ul class="medal-row">${list.join('')}</ul>` : '<p class="empty">Aucune médaille pour l’instant. Ouvre un booster pour gagner la première.</p>'}</section>`;
}

/** One box for each road with a badge, and for the open one. The badges of the former arenas stay with those who won them. */
function badgeBoxes(player) {
  const figure = (face, won = true) => `<figure class="${won ? '' : 'empty-slot'}" title="${esc(won ? face.name : 'À gagner')}">${badge(face, won, 72)}</figure>`;
  const boxes = routes.map(route => {
    const count = routeBadges(player, route);
    const done = routeDone(player, route);
    const hidden = secretsOf(route).filter(secret => secretWon(player, secret));
    if (!count && !hidden.length && route !== currentRoute(player)) return '';
    return `<article class="badge-road ${done ? 'done' : ''}" style="--road:${roadColor(route.wrestlemania)}"><header><h3>${route.year}</h3><p>${esc(route.wrestlemania)}<br><b>${count}/${route.arenas.length}</b> badges</p>${done ? belt(true, 150, route.wrestlemania) : ''}</header>
      <div class="badge-box">${route.arenas.map(arena => figure(arena, hasBadge(player, arena))).join('')}</div>
      ${hidden.length ? `<h4>Badges cachés</h4><div class="badge-box">${hidden.map(secret => figure(secretFace(player, secret))).join('')}</div>` : ''}</article>`;
  });
  const former = [...[...champions, cena].filter(champion => hasBadge(player, champion)), ...formerSecrets.filter(secret => secretWon(player, secret))];
  if (former.length) boxes.push(`<article class="badge-road"><header><h3>Anciennes arènes</h3></header><div class="badge-box">${former.map(face => figure(face)).join('')}</div></article>`);
  return `<section class="obj-sec"><div class="sec-head"><h2>Badges</h2><a class="ul-link" href="tour">Continuer la route</a></div><div class="badge-roads">${boxes.join('')}</div></section>`;
}

function profileTab(player, show) {
  const last = Object.keys(player.cards).filter(id => owned(id)).slice(-6).reverse();
  return `${chest(player)}${stats(player)}${showcase(player, show)}${medals(player)}${badgeBoxes(player)}
    ${last.length ? `<section class="obj-sec"><div class="sec-head"><h2>Dernières cartes découvertes</h2><a class="ul-link" href="collection?vue=cartes">Toutes mes cartes</a></div><div class="card-grid">${last.map(id => `<button type="button" class="card-btn" data-card="${esc(id)}">${cardFace(id, { count: owned(id) })}</button>`).join('')}</div></section>` : ''}`;
}

function backsTab(player) {
  const now = backOf(player);
  return `<div class="backs"><section class="back-now"><h2>Mon dos actuel</h2>${cardBack(now)}<p><b>${esc(now.name)}</b></p></section>
    <section class="back-list"><h2>Choisir mon dos de carte</h2><p class="muted">Il s’affiche sur les cartes cachées de <a class="ul-link" href="jeux?jeu=memory">Memory</a>. Boosty en offre trois, aux paliers de <a class="ul-link" href="partenaire">votre amitié</a>. D’autres arriveront plus tard.</p>
      <div class="back-grid">${backs.map(back => (!hasBack(player, back.id) ? `<button type="button" disabled>${cardBack(back)}<span>${icon('lock', 14)}Palier ${backStep(back.id)} de Boosty</span></button>` : `<button type="button" id="back-${back.id}" data-act="back" data-id="${back.id}" aria-pressed="${back === now}">${cardBack(back)}<span>${back === now ? icon('check', 16, '', 3) : ''}${esc(back.name)}</span></button>`)).join('')}</div></section></div>`;
}

function settingsTab(player) {
  const titles = titlesOf(player);
  const worn = player.road?.title ?? '';
  return `<form data-form="rename" class="panel-form card-hard"><label>Ton pseudo <input id="rename" data-keep type="text" name="name" maxlength="24" value="${esc(player.name)}" required></label><button class="btn-green-sm">${icon('pencil', 16)}Changer</button>
      <p class="muted">Tu joues en invité. Ta partie est liée à ce navigateur${isLocal() ? ', et enregistrée seulement sur cet appareil' : ''} : effacer ses données te ferait repartir de zéro.</p></form>
    <section class="obj-sec" id="reglages"><div class="sec-head"><h2>Réglages</h2></div><div class="settings card-hard">
      ${titles.length ? `<label class="setting"><span><b>Titre</b><span class="muted">Il apparaît sous ton pseudo${isLocal() ? '' : ', ici et dans le classement'}.</span></span><select id="title" class="select-box" data-input="title"><option value="">Aucun</option>${titles.map(title => `<option ${title === worn ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select></label>` : ''}
      ${setting('spoiler', noSpoiler(), 'Anti-spoiler', 'À l’ouverture d’un booster, les cartes derrière la première restent noires.')}
      ${setting('sound', soundOn(), 'Sons', 'Petits bruitages pendant les ouvertures et les jeux.')}</div></section>${isLocal() ? saving() : ''}${testTools && !isLocal() ? tools() : ''}`;
}

export function render() {
  const { player } = state.game;
  const show = showcaseOf(player, book);
  const body = { profil: () => profileTab(player, show), dos: () => backsTab(player), reglages: () => settingsTab(player) }[tab];
  return `<div class="page-col profil">${banner(player, show)}
    <div class="seg profil-tabs" role="tablist">${tabs.map(([id, label]) => `<button type="button" role="tab" id="tab-${id}" data-act="tab" data-id="${id}" class="${tab === id ? 'on' : ''}" aria-selected="${tab === id}">${label}</button>`).join('')}</div>
    ${body()}</div>`;
}

/** Opens the settings when a link asks for one of their sections. */
export function start(draw) {
  const reveal = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
  addEventListener('hashchange', () => {
    if (!settingsHashes.includes(location.hash)) return;
    tab = 'reglages';
    draw();
    reveal();
  });
  if (location.hash) requestAnimationFrame(reveal);
}
export const inputs = {
  importSave() {
    const field = document.getElementById('save-file');
    const file = field?.files?.[0];
    if (field) field.value = '';
    if (file) importSave(file);
  },
  spoiler: () => setNoSpoiler(!noSpoiler()),
  sound: () => toggleSound(),
  title: id => send({ type: 'title', id }, 'Titre changé.'),
};
export const forms = {
  rename: data => send({ type: 'rename', name: data.get('name') }, 'Pseudo changé.'),
  async code(data) {
    const reply = await send({ type: 'code', id: data.get('code') });
    if (!reply) return;
    const { energy, coins, cards } = codes[reply.result[0]];
    const gifts = [energy && `${energy} d’énergie`, coins && `${coins} pièces`, cards && `${cards.length} carte${cards.length > 1 ? 's' : ''}`].filter(Boolean);
    toast(`Code accepté : +${gifts.join(', +')}.`);
    const field = document.getElementById('code');
    if (field) field.value = '';
  },
};
export const actions = {
  tab({ dataset: { id } }, draw) { tab = id; draw(); },
  banner: chooseBanner,
  showcase: chooseCards,
  back: ({ dataset: { id } }) => send({ type: 'profile-back', id }, 'Dos de carte changé.'),
  exportSave,
  chest: () => send({ type: 'chest' }, `Coffre ouvert : +${chestReward} pièces.`),
  reset() {
    const { dialog } = openDialog({
      title: 'Réinitialiser ma progression',
      body: `<p>Tes cartes, tes pièces, ton énergie, tes badges, tes exploits et tes jeux du jour repartent de zéro. Tes ventes et tes échanges en cours sont annulés.</p><p><b>Impossible de revenir en arrière.</b></p>
        <div class="reset-do"><button type="button" class="btn-white" data-act="close">Garder ma partie</button><button type="button" class="btn-danger" data-act="yes">Tout effacer</button></div>`,
      actions: {
        async yes() {
          dialog.close();
          if (!await send({ type: 'reset' })) return;
          forgetGame();
          location.href = './';
        },
      },
    });
  },
};
