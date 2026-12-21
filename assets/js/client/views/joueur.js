import { cena, champions } from '../../champions.js';
import { codes, testTools } from '../../codes.js';
import { hasBadge, routeDone, routes } from '../../road.js';
import { formerSecrets, secretFace, secrets, secretWon, titlesOf } from '../../secrets.js';
import { cardFace, openDialog, owned, send, state, toast } from '../core.js';
import { sparringId } from '../../sparring.js';
import { isLocal } from '../api.js';
import { badge, belt, coin, esc, icon } from '../markup.js';
import { chestClaim, chestReward } from '../../progress.js';
import { noSpoiler, setNoSpoiler } from '../preferences.js';
import { soundOn, toggleSound } from '../sound.js';

const setting = (name, on, label, help) => `<label class="setting"><span><b>${label}</b><span class="muted">${help}</span></span><input type="checkbox" role="switch" id="set-${name}" data-input="${name}" ${on ? 'checked' : ''}></label>`;

const tools = () => `<section class="obj-sec" id="tests"><div class="sec-head"><h2>Outils de test</h2><p class="muted-sm">Absents de la version finale</p></div><div class="settings card-hard">
      <form data-form="code" class="setting tool"><label for="code"><b>Entrer un code</b><span class="muted">Un code peut donner de l’énergie, des pièces ou des cartes.</span></label><span class="tool-do"><input id="code" data-keep type="text" name="code" maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" required><button class="btn-green-sm">Valider</button></span></form>
      <div class="setting tool"><span><b>Réinitialiser ma progression</b><span class="muted">Tu recommences comme un nouveau joueur, avec le même pseudo.</span></span><button type="button" class="btn-white" data-act="reset">Réinitialiser</button></div></div></section>`;

const saveVersion = 1;
const saving = () => `<section class="obj-sec" id="sauvegarde"><div class="sec-head"><h2>Ma sauvegarde</h2></div><div class="settings card-hard">
      <div class="setting"><span><b>Exporter ma partie</b><span class="muted">Un fichier à garder, pour ne rien perdre ou pour continuer sur un autre appareil.</span></span><button type="button" class="btn-white" data-act="exportSave">${icon('download', 16)}Exporter</button></div>
      <div class="setting"><span><b>Importer une partie</b><span class="muted">Remplace la partie de ce navigateur par celle d’un fichier exporté.</span></span><label class="btn-white" for="save-file">${icon('upload', 16)}Importer</label><input id="save-file" class="save-file" type="file" accept=".json,application/json" data-input="importSave"></div></div></section>`;

/** Every key of the game kept by this browser. */
const savedKeys = () => Object.keys(localStorage).filter(key => key.startsWith('slampocket-'));

function exportSave() {
  const data = Object.fromEntries(savedKeys().map(key => [key, localStorage.getItem(key)]));
  const blob = new Blob([JSON.stringify({ game: 'slampocket', version: saveVersion, saved: new Date().toISOString(), data })], { type: 'application/json' });
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `slampocket-${state.game.player.name.replace(/[^\w-]+/g, '_')}-${new Date().toISOString().slice(0, 10)}.json` });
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
    toast('Ce fichier n’est pas une sauvegarde de SlamPocket.', true);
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
  const kept = ['slampocket-no-spoiler', 'slampocket-mission-pin', 'slampocket-sound', 'slampocket-local-v3'];
  for (const key of Object.keys(localStorage)) if (key.startsWith('slampocket-') && !kept.includes(key)) localStorage.removeItem(key);
}

/** The daily reward: open it once a day on the profile. */
function chest(player) {
  const opened = Object.hasOwn(player.claims, chestClaim(player.daily.date));
  return `<div class="wide-card chest"><span class="wc-ic green">${icon('gift', 20)}</span><div class="wc-txt"><p class="wc-t">Coffre du jour : ${chestReward} pièces</p><p>${opened ? 'Déjà ouvert. Reviens demain.' : 'Ta récompense quotidienne t’attend.'}</p></div>
    <button type="button" class="${opened ? 'btn-chest' : 'btn-green-sm'}" data-act="chest" ${opened ? 'disabled' : ''}>${opened ? 'Ouvert' : 'Ouvrir le coffre'}</button></div>`;
}

export function render() {
  const { player, players } = state.game;
  const rivals = players.filter(entry => entry.id !== sparringId);
  const cards = Object.keys(player.cards).filter(id => owned(id));
  const belts = routes.filter(route => routeDone(player, route));
  // The badges of the former arenas stay on the profile of those who won them.
  const badges = [...[...champions, cena].filter(champion => hasBadge(player, champion)), ...routes.flatMap(route => route.arenas.filter(arena => hasBadge(player, arena))), ...secrets.filter(secret => secretWon(player, secret)).map(secret => secretFace(player, secret)), ...formerSecrets.filter(secret => secretWon(player, secret))];
  const titles = titlesOf(player);
  const worn = player.road?.title ?? '';
  const stats = [['Cartes différentes', cards.length], ['Boosters ouverts', player.opened], ['Jeux gagnés', player.wins], ['Doublons recyclés', player.recycled], ...(isLocal() ? [] : [['Rang', `${rivals.findIndex(entry => entry.id === player.id) + 1}/${rivals.length}`]])];
  return `<div class="page-col"><div class="profile"><span class="avatar big">${esc(player.name.slice(0, 2).toUpperCase())}</span><div><h1 class="h-page">${esc(player.name)}</h1>${worn ? `<p class="worn">${esc(worn)}</p>` : ''}<p class="lead">${coin(18)} ${player.coins} pièces · ${player.energy}/10 d'énergie${player.road?.bonus ? `, ${player.road.bonus} en bonus` : ''}</p></div></div>
    ${chest(player)}
    <div class="stat-row">${stats.map(([label, value]) => `<div class="card-hard"><b>${value}</b><span>${label}</span></div>`).join('')}</div>
    <form data-form="rename" class="panel-form card-hard"><label>Ton pseudo <input id="rename" data-keep type="text" name="name" maxlength="24" value="${esc(player.name)}" required></label><button class="btn-green-sm">${icon('pencil', 16)}Changer</button>
      <p class="muted">Tu joues en invité. Ta partie est liée à ce navigateur${isLocal() ? ', et enregistrée seulement sur cet appareil' : ''} : effacer ses données te ferait repartir de zéro.</p></form>
    <section class="obj-sec" id="reglages"><div class="sec-head"><h2>Réglages</h2></div><div class="settings card-hard">
      ${titles.length ? `<label class="setting"><span><b>Titre</b><span class="muted">Il apparaît sous ton pseudo${isLocal() ? '' : ', ici et dans le classement'}.</span></span><select id="title" class="select-box" data-input="title"><option value="">Aucun</option>${titles.map(title => `<option ${title === worn ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select></label>` : ''}
      ${setting('spoiler', noSpoiler(), 'Anti-spoiler', 'À l’ouverture d’un booster, les cartes derrière la première restent noires.')}
      ${setting('sound', soundOn(), 'Sons', 'Petits bruitages pendant les ouvertures et les jeux.')}</div></section>${isLocal() ? saving() : ''}${testTools && !isLocal() ? tools() : ''}
    <section class="obj-sec"><div class="sec-head"><h2>Badges</h2><a class="ul-link" href="tour">Voir la route</a></div>${belts.length ? `<div class="badge-box belts">${belts.map(route => `<figure class="showcase">${belt(true, 260, route.wrestlemania)}</figure>`).join('')}</div>` : ''}${badges.length ? `<div class="badge-box">${badges.map(champion => `<figure>${badge(champion, true)}<figcaption>${esc(champion.name)}</figcaption></figure>`).join('')}</div>` : '<p class="empty">Aucun badge pour l’instant. Le premier t’attend sur la route de WrestleMania.</p>'}</section>
    <section class="obj-sec"><div class="sec-head"><h2>Dernières cartes découvertes</h2><a class="ul-link" href="collection?vue=cartes">Toutes mes cartes</a></div>${cards.length ? `<div class="card-grid">${cards.slice(-6).reverse().map(id => `<button type="button" class="card-btn" data-card="${esc(id)}">${cardFace(id, { count: owned(id) })}</button>`).join('')}</div>` : '<p class="muted">Ouvre ton premier booster pour commencer.</p>'}</section></div>`;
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
