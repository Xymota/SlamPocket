// Boosty on the pages: beside the booster on the page of boosters, in the corner of the others. A click gives him a hug.
import { hugsLeft, isGold } from '../partner.js';
import { boosty, goldBoosty } from './art.js';
import { send, state } from './core.js';
import { boostySize } from './preferences.js';

const still = matchMedia('(prefers-reduced-motion: reduce)');

export const boostyArt = () => (isGold(state.game.player) ? goldBoosty : boosty);
export const boostyButton = id => `<button type="button" class="hug" id="${id}" data-hug aria-label="Faire un câlin à Boosty">${boostyArt()}</button>`;

/** The size chosen, on the page: the styles read it, and hide him when he is off. */
export const applyBoosty = () => { document.documentElement.dataset.boosty = boostySize(); };

let drawn;
export function drawBuddy() {
  applyBoosty();
  const gold = isGold(state.game.player);
  if (drawn === gold) return;
  drawn = gold;
  document.getElementById('buddy').innerHTML = boostyButton('boosty-corner');
}

/** He jumps for joy, with a heart. Past the hugs of the day he still likes it, without friendship. */
export async function hug({ id }) {
  const box = document.getElementById(id).getBoundingClientRect();
  const counts = hugsLeft(state.game.player) > 0;
  if (counts && !await send({ type: 'partner-hug' })) return;
  const heart = document.createElement('span');
  heart.className = 'hug-heart';
  heart.setAttribute('role', 'status');
  heart.textContent = counts ? '♥ +1' : '♥';
  heart.style.cssText = `left:${box.left + box.width / 2}px;top:${Math.max(76, box.top)}px`;
  document.body.append(heart);
  setTimeout(() => heart.remove(), 1000);
  if (still.matches) return;
  // The page may have been drawn again: he is a new element.
  document.getElementById(id)?.querySelector('svg').animate(
    [{ transform: 'none' }, { transform: 'scale(1.08, .9)' }, { transform: 'translateY(-14%) scale(.96, 1.06) rotate(-4deg)' }, { transform: 'scale(1.06, .94)' }, { transform: 'none' }],
    { duration: 520, easing: 'ease-out' });
}
