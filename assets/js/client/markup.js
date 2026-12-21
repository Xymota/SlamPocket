// HTML helpers shared by the build (page shell) and the browser (views).
import { ICONS } from './icons.js';

export const esc = value => String(value)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function icon(name, size = 16, cls = '', stroke = 2) {
  if (!ICONS[name]) throw new Error('Unknown icon: ' + name);
  return `<svg class="ic ${cls}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;
}

export const coin = (size = 16) =>
  `<svg class="coin" width="${size}" height="${size}" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="#ffd34d" stroke="#102033" stroke-width="1.6"/><circle cx="8" cy="8" r="3.6" fill="none" stroke="#102033" stroke-width="1.4"/></svg>`;

export const battery = (size = 14) =>
  `<svg class="batt" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2"/><path d="M6 10v4M9.5 10v4M13 10v4"/></svg>`;

/** The back of a card. Every game uses this one, so that players can choose their own later. */
export const cardBack = () => '<span class="card-back" aria-hidden="true"><b><i>Slam</i>Pocket</b></span>';

/** A steel folding chair, the trap of Ring Flip. */
export const chair = (size = 20) =>
  `<svg class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 2.5h8l1 8H8z"/><path d="M8 10.5 5.5 21.5M16 10.5l2.5 11M6 14.5h12.5M8.5 14.5l7 7M15.5 14.5l-7 7"/></svg>`;

/** The badge of an arena: a belt plate with the champion's finishing move. */
export function badge({ badge: name, icon: symbol }, won, size = 96) {
  return `<svg class="plate ${won ? 'on' : ''}" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Badge ${esc(name)}${won ? '' : ', à gagner'}">
    <path class="plate-edge" d="M50 3 66 11 84 11 88 29 97 45 89 61 88 79 69 84 50 97 31 84 12 79 11 61 3 45 12 29 16 11 34 11Z"/>
    <circle class="plate-ring" cx="50" cy="42" r="25"/>
    <svg x="33" y="25" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[symbol]}</svg>
    <path class="plate-band" d="M7 65h86v15H7z"/><text x="50" y="76" text-anchor="middle" ${name.length > 9 ? 'textLength="74" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(name)}</text></svg>`;
}

/** The belt of the region, won at WrestleMania. */
/** A championship belt; `name` is written on its band. */
export const belt = (won, size = 220, name = 'WWE Championship') => `<svg class="plate belt ${won ? 'on' : ''}" width="${size}" height="${size / 2}" viewBox="0 0 220 110" role="img" aria-label="${esc(name)}${won ? '' : ', à gagner'}">
  <path class="plate-edge" d="M4 38 52 30h116l48 8v34l-48 8H52L4 72Z"/><path class="plate-edge" d="M110 4 136 12 158 10 162 34 174 55 162 76 158 100 136 98 110 106 84 98 62 100 58 76 46 55 58 34 62 10 84 12Z"/>
  <circle class="plate-ring" cx="110" cy="40" r="23"/><circle class="plate-ring" cx="27" cy="55" r="10"/><circle class="plate-ring" cx="193" cy="55" r="10"/>
  <svg x="94" y="24" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS.crown}</svg>
  <path class="plate-band" d="M50 69h120v18H50z"/><text x="110" y="82" text-anchor="middle" textLength="108" lengthAdjust="spacingAndGlyphs">${esc(name)}</text></svg>`;

/** Brand mark: a little pocket with a card peeking out. */
export const brandMark = (size = 36) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 36 36" aria-hidden="true"><rect x="13" y="3" width="14" height="18" rx="2.5" fill="#c8283c" stroke="#102033" stroke-width="2" transform="rotate(12 20 12)"/><rect x="8" y="5" width="14" height="18" rx="2.5" fill="#38bdf8" stroke="#102033" stroke-width="2" transform="rotate(-8 15 14)"/><path d="M14.6 8.5l1.3 2.7 3 .4-2.2 2.1.6 3-2.7-1.4-2.6 1.4.5-3-2.2-2.1 3-.4z" fill="#fff" stroke="#102033" stroke-width="1.1" stroke-linejoin="round"/><rect x="4" y="18" width="26" height="16" rx="4" fill="#ffd34d" stroke="#102033" stroke-width="2"/></svg>`;

const PALETTE = [
  '#c8283c', '#102033', '#2346ff', '#7c3aed', '#0f9d58', '#e11d74', '#d97706', '#0ea5e9',
];

/** The photo of its booster, for the editions that have one. */
export const boosterPhoto = ({ picture }) => (picture?.startsWith('booster-') ? 'assets/' + picture : '');
/** The booster of an edition or its logo, or its name drawn when there is no picture. */
export const editionPicture = ({ name, picture }, w = 220, h = 64) => (picture ? `<img class="${picture.startsWith('booster-') ? 'set-pack' : 'set-shot'}" src="assets/${esc(picture)}" alt="" loading="lazy">` : setLogo(name, w, h));
export const editionBanner = ({ name, picture }) => (picture ? `<img class="${picture.startsWith('booster-') ? 'edition-pack' : 'edition-shot'}" src="assets/${esc(picture)}" alt="${esc(name)}">` : setLogo(name, 420, 130, 'edition-logo'));

/** A drawn wordmark for a series or an edition. */
export function setLogo(name, w = 112, h = 56, cls = '') {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const words = name.split(/\s+/);
  const half = Math.ceil(words.length / 2);
  const lines = words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : words;
  const size = Math.max(7, Math.round(h * (lines.length > 1 ? 0.36 : 0.5)));
  const text = lines.map((line, index) => {
    const length = Math.min(Math.round(w * 0.8), Math.round(line.length * size * 0.72));
    const y = lines.length > 1 ? h / 2 - 2 + (index === 0 ? -size * 0.12 : size * 0.95) : h / 2 + size * 0.36;
    return `<text x="${w / 2}" y="${y.toFixed(1)}" text-anchor="middle" textLength="${length}" lengthAdjust="spacingAndGlyphs">${esc(line.toUpperCase())}</text>`;
  }).join('');
  return `<svg class="setlogo ${cls}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(name)}"><g transform="rotate(-4 ${w / 2} ${h / 2})" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="${PALETTE[hash % PALETTE.length]}" stroke="#102033" stroke-width="${Math.max(1.5, size / 6).toFixed(1)}" stroke-linejoin="round" paint-order="stroke">${text}</g></svg>`;
}

/** The questions of a quiz with the right answers, once it is over. */
export const quizSummary = (questions, answers) => `<ul class="quiz-sum">${questions.map(({ name, question, answer }, index) => `<li>${icon(answers[index] === answer ? 'check' : 'x', 18, '', 3)}<span>${name ? `<i>${esc(name)}</i>` : ''}${esc(question)}<b>${esc(answer)}</b>${answers[index] === answer ? '' : `<i>Ta réponse : ${esc(answers[index])}</i>`}</span></li>`).join('')}</ul>`;
export const progressBar = (have, need, cls = '') =>
  `<span class="prog ${cls}"><i style="width:${need ? Math.min(100, (have / need) * 100) : 0}%"></i></span>`;

export const reward = coins => `<span class="rwd"><span class="rwd-c">${coin(16)}<code>${coins}</code></span></span>`;

export const clock = ms => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return hours ? `${hours} h ${String(minutes).padStart(2, '0')}` : `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
};
/** Text kept up to date every second by the page. */
export const countdown = until => `<b class="mono" data-until="${until}">${clock(until - Date.now())}</b>`;
