// The shine of the foil cards: it follows the mouse, the finger, or the tilt of the phone.
const strength = { 'Finishing Move': 1, 'Signature Move': 1, Ceinture: 2, Titre: 2, Champion: 2, 'Limited Edition': 3 };
/** 0 for an ordinary card, up to 3 for a Limited Edition. */
export const foilOf = card => strength[card.series] ?? 0;

const still = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
let lit;

function aim(element, x, y) {
  element.style.setProperty('--mx', Math.min(1, Math.max(0, x)).toFixed(3));
  element.style.setProperty('--my', Math.min(1, Math.max(0, y)).toFixed(3));
}
function release() {
  lit?.classList.remove('lit');
  lit?.style.removeProperty('--mx');
  lit?.style.removeProperty('--my');
  lit = undefined;
}
function follow(event) {
  const target = event.target instanceof Element ? event.target : undefined;
  const card = target?.closest('.tcg.foil') ?? target?.closest('.stack-top, .card-btn')?.querySelector('.tcg.foil');
  if (card !== lit) { release(); lit = card ?? undefined; }
  if (!lit) return;
  const box = lit.getBoundingClientRect();
  lit.classList.add('lit');
  aim(lit, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
}

let rest;
function lean({ beta, gamma }) {
  if (beta === null || gamma === null) return;
  // The way the phone is held at first is the middle of the shine.
  rest ??= { beta, gamma };
  root.classList.add('tilting');
  aim(root, 0.5 + (gamma - rest.gamma) / 50, 0.5 + (beta - rest.beta) / 50);
}

export function startFoil() {
  // The shine of a landscape picture only covers the picture.
  document.addEventListener('load', ({ target }) => {
    if (target.matches?.('.tcg-photo')) target.closest('.tcg').classList.toggle('lying', target.naturalWidth > target.naturalHeight);
  }, true);
  if (still.matches) return;
  document.addEventListener('pointermove', follow, { passive: true });
  document.addEventListener('pointerdown', follow, { passive: true });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, event => { if (event.pointerType !== 'mouse') release(); });
  root.addEventListener('pointerleave', release);
  if (!('DeviceOrientationEvent' in window) || !matchMedia('(pointer: coarse)').matches) return;
  const listen = () => addEventListener('deviceorientation', lean);
  // An iPhone only gives its tilt after a question, asked when a foil card is touched for the first time.
  if (!DeviceOrientationEvent.requestPermission) { listen(); return; }
  const ask = async event => {
    if (!event.target.closest('.tcg.foil, .stack-top')) return;
    document.removeEventListener('click', ask, true);
    try { if (await DeviceOrientationEvent.requestPermission() === 'granted') listen(); } catch { /* the finger still moves the shine */ }
  };
  document.addEventListener('click', ask, true);
}
