// Boosty lives on the page: its titles and its blocks are his platforms, he walks on them and jumps from one to the other.
// He never stops on a text, a picture or a control, and lets the clicks through while he jumps. He can be lifted, and thrown.
const between = (a, b) => a + Math.random() * (b - a);

/** An empty place that a page keeps for him, where he is bigger: beside the booster. */
export const boostySpot = '<span class="boosty-spot" aria-hidden="true"></span>';

/** His shape, from his width: his height, and the empty part on each side of his feet. */
const tall = 270 / 212;
const side = 0.18;

/**
 * Where a character of this width can stand on the line from `left` to `right`, without covering any of the `blocks` above it.
 * Gives the free stretches [from, to] of his left edge. His arms may go past the ends of the line, his feet may not.
 */
export function freeStretches({ left, right, y }, width, blocks, page = Infinity) {
  const top = y - width * tall;
  let free = [[Math.max(4, left - width * side), Math.min(page - 4 - width, right - width * (1 - side))]];
  for (const block of blocks) {
    if (block.bottom <= top + 2 || block.top >= y - 2) continue;
    free = free.flatMap(([from, to]) => [[from, Math.min(to, block.left - width)], [Math.max(from, block.right), to]]);
    free = free.filter(([from, to]) => to >= from);
  }
  return free.filter(([from, to]) => to >= from);
}

/** A point of a jump, `t` from 0 to 1: always higher than both ends in the middle, even towards a much higher block. */
export function arc(from, to, t) {
  const climb = to.y - from.y;
  const height = Math.abs(climb) / 3 + 46;
  return { x: from.x + (to.x - from.x) * t, y: from.y + climb * t - 4 * height * t * (1 - t) };
}

const gravity = 2400;
const limit = (value, most) => Math.max(-most, Math.min(most, value));
/** A moment of his flight once thrown: he falls, and bounces off the sides of `box`, each time more softly. `hit` says which side. */
export function fly({ x, y, vx, vy, width }, seconds, box) {
  const body = { width, vx, vy: vy + gravity * seconds };
  body.x = x + vx * seconds;
  body.y = y + body.vy * seconds;
  if (body.x < box.left || body.x > box.right - width) {
    body.hit = 'side';
    body.vx = Math.abs(vx) * 0.72 * (body.x < box.left ? 1 : -1);
    body.x = Math.max(box.left, Math.min(box.right - width, body.x));
  }
  if (body.y - width * tall < box.top && body.vy < 0) {
    body.hit = 'top';
    body.y = box.top + width * tall;
    body.vy *= -0.5;
  } else if (body.y > box.bottom) {
    body.hit = 'bottom';
    body.y = box.bottom;
    body.vy *= -0.55;
    body.vx *= 0.8;
  }
  return body;
}

let canvas;
/** The top of the capital letters of a title, on its first line: the floor he walks on. */
function titleLine(title) {
  const range = document.createRange();
  range.selectNodeContents(title);
  const rects = [...range.getClientRects()].filter(({ width, height }) => width > 2 && height > 2);
  if (!rects.length) return undefined;
  const first = rects.reduce((a, b) => (b.top < a.top - 4 ? b : a));
  const line = rects.filter(({ top }) => Math.abs(top - first.top) < 4);
  const style = getComputedStyle(title);
  canvas ??= document.createElement('canvas').getContext('2d');
  canvas.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const { fontBoundingBoxAscent, actualBoundingBoxAscent } = canvas.measureText('H');
  return { left: Math.min(...line.map(({ left }) => left)), right: Math.max(...line.map(({ right }) => right)), y: first.top + fontBoundingBoxAscent - actualBoundingBoxAscent };
}

const solid = 'a, button, input, select, textarea, img, svg, canvas, video';
const clear = color => color === 'transparent' || /, 0\)$/.test(color);
const roots = ['#local-note', '#view', '.site-footer'];
const overlays = '#news > *, .toasts > *, .floater';
const navigation = '.bottom-nav';

/** What is on the screen: the places to stand on, and what he must not cover. */
function look() {
  const spots = [];
  const blocks = [];
  const add = (rect, el) => {
    if (rect.width > 2 && rect.height > 2) blocks.push({ el, left: rect.left - 3, right: rect.right + 3, top: rect.top + scrollY, bottom: rect.bottom + scrollY });
  };
  const visit = (el, slides) => {
    const rect = el.getBoundingClientRect();
    if (rect.bottom < -40 || rect.top > innerHeight + 40) return;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return;
    if (el.matches('.boosty-spot')) { spots.push({ kind: 'home', el }); return; }
    const isSolid = el.matches(solid);
    const painted = !clear(style.backgroundColor) || style.backgroundImage !== 'none' || (parseFloat(style.borderTopWidth) > 0 && !clear(style.borderTopColor));
    if (isSolid || (painted && rect.height < 28)) add(rect, el);
    // Nothing that slides sideways or leans is a floor.
    const flat = style.transform === 'none' || /^matrix\([^,]+, 0, 0,/.test(style.transform);
    if (el.matches('h1, h2')) spots.push({ kind: 'title', el });
    else if (painted && flat && !slides && rect.height >= 28 && rect.width >= 60) spots.push({ kind: 'block', el });
    if (isSolid) return;
    for (const node of el.childNodes) {
      if (node.nodeType === 1) visit(node, slides || el.scrollWidth > el.clientWidth + 2);
      else if (node.nodeType === 3 && node.data.trim()) {
        const range = document.createRange();
        range.selectNode(node);
        for (const box of range.getClientRects()) add(box, el);
      }
    }
  };
  for (const root of document.querySelectorAll(roots)) visit(root, false);
  for (const el of document.querySelectorAll(overlays)) add(el.getBoundingClientRect(), el);
  return { spots, blocks };
}

/** The views are drawn again after each action: a place is found again by its way down from the view. */
function wayTo(el) {
  const way = [];
  let node = el;
  while (!node.id && node.parentElement) { way.unshift([...node.parentElement.children].indexOf(node)); node = node.parentElement; }
  return { from: node.id, way, tag: el.tagName, cls: el.className };
}
function follow({ from, way, tag, cls }) {
  const el = way.reduce((node, index) => node?.children[index], document.getElementById(from));
  return el?.tagName === tag && el.className === cls ? el : undefined;
}

export function roam() {
  const buddy = document.getElementById('buddy');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  const shown = () => getComputedStyle(buddy).display !== 'none';
  if (buddy.dataset.roams || !shown()) return;
  buddy.dataset.roams = 'yes';
  const ground = { kind: 'ground' };
  /** `offset`: from the left end of his place to his left edge. */
  let me = { spot: ground, offset: 8, width: 0 };
  let acting = false;
  let stale = false;
  let changed = 0;
  let next = 0;
  let last = [];
  /** Where he is drawn, on the screen. */
  let drawn;
  /** The finger or the mouse button down on him, then what holds or carries him until he lands. */
  let pressed;
  let held;
  const caught = Symbol('caught');

  const sized = kind => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(kind === 'home' ? '--boosty-home' : '--boosty'));
  const pageWidth = () => document.documentElement.clientWidth;
  const ceiling = () => scrollY + document.querySelector('.site-header').getBoundingClientRect().bottom;
  const floor = () => {
    const bar = document.querySelector(navigation)?.getBoundingClientRect();
    return scrollY + (bar?.height ? bar.top : innerHeight);
  };
  /** The line of a place, in the page. Undefined once it is no longer there. */
  function line(spot) {
    if (spot.kind === 'ground') return { left: 0, right: pageWidth(), y: floor() };
    if (!spot.el.isConnected) spot.el = follow(spot.way) ?? spot.el;
    const rect = spot.el.getBoundingClientRect();
    if (!spot.el.isConnected || !(rect.width || rect.height)) return undefined;
    if (spot.kind === 'title') { const top = titleLine(spot.el); return top && { ...top, y: top.y + scrollY }; }
    if (spot.kind === 'home') return { left: rect.left, right: rect.right, y: rect.bottom + scrollY };
    const corner = Math.min(parseFloat(getComputedStyle(spot.el).borderTopLeftRadius) || 0, rect.height / 2) / 2;
    return { left: rect.left + corner, right: rect.right - corner, y: rect.top + scrollY };
  }
  /** The free stretches of a place, with his full size there or, when it is tight, a smaller one. */
  function room(spot, blocks) {
    const floorLine = line(spot);
    if (!floorLine) return undefined;
    const full = sized(spot.kind);
    if (spot.kind === 'home') return { spot, line: floorLine, width: full, free: [[floorLine.left, floorLine.left]] };
    const others = blocks.filter(({ el }) => spot.kind !== 'title' || !spot.el.contains(el));
    for (const scale of [1, 0.85, 0.7]) {
      const width = full * scale;
      const free = freeStretches(floorLine, width, others, pageWidth());
      if (free.length && floorLine.y - width * tall >= ceiling() - 2) return { spot, line: floorLine, width, free };
    }
    return undefined;
  }
  /** Whole on the screen, between the header and the bottom. */
  const onScreen = ({ line: { y }, width }) => y - width * tall >= ceiling() - 2 && y <= floor() + 1;

  function put({ x, y, width }, fixed = me.spot.kind === 'ground') {
    buddy.classList.toggle('ground', fixed);
    buddy.style.width = width + 'px';
    buddy.style.transform = `translate(${x}px, ${fixed ? y - scrollY : y}px)`;
    drawn = { x, y: y - scrollY, width };
  }
  const position = () => { const at = line(me.spot); return at && { x: Math.max(4, Math.min(pageWidth() - me.width - 4, at.left + me.offset)), y: at.y, width: me.width }; };
  /** Back on his place after the page moved. False when the place is gone. */
  function settle() {
    if (held) return true;
    const at = position();
    if (at) put(at);
    return Boolean(at);
  }
  /** Out of the corner of the screen only half of him shows, when there is something to read behind. */
  function crouch(blocks) {
    const { x, y, width } = position();
    const hides = me.spot.kind === 'ground' && blocks.some(block => block.left < x + width && block.right > x && block.top < y && block.bottom > y - width * tall);
    buddy.classList.toggle('low', hides);
    if (hides) put({ x, y: y + width * tall * 0.62, width });
  }

  const drawing = () => buddy.querySelector('.boosty');
  const squash = (x, y, turn = 0) => { drawing().style.transform = x === 1 && y === 1 && !turn ? '' : `scale(${x}, ${y}) rotate(${turn}deg)`; };
  /** Stops with `caught` when he is taken in the middle of it. */
  const tween = (ms, draw) => new Promise((done, stop) => {
    let start;
    const frame = now => {
      if (held) { stop(caught); return; }
      start ??= now;
      const t = Math.min(1, (now - start) / ms);
      draw(t);
      if (t < 1) requestAnimationFrame(frame); else done();
    };
    requestAnimationFrame(frame);
  });
  const gaze = (x, y) => { buddy.style.setProperty('--look-x', x + 'px'); buddy.style.setProperty('--look-y', y + 'px'); };

  async function jump({ spot, line: target, width, free }) {
    const [from, to] = free.reduce((a, b) => (b[1] - b[0] > a[1] - a[0] ? b : a));
    const goal = { spot, offset: between(from, to) - target.left, width };
    if (spot.el) spot.way = wayTo(spot.el);
    last = [spot.way?.way.join(), ...last].slice(0, 2);
    const start = position() ?? { x: 8, y: floor(), width: me.width || width };
    // From out of the screen, he comes in by the nearest edge.
    start.y = Math.max(ceiling() - 20, Math.min(floor() + start.width * tall, start.y));
    const fixed = me.spot.kind === 'ground' ? start.y - scrollY : undefined;
    me = goal;
    if (quiet.matches) { buddy.classList.remove('low'); settle(); return; }
    let end = position() ?? start;
    gaze(Math.sign(end.x - start.x) * 5, end.y < start.y ? -4 : 3);
    await tween(150, t => squash(1 + 0.12 * t, 1 - 0.2 * t));
    buddy.classList.remove('low');
    buddy.classList.add('air');
    if (fixed !== undefined) start.y = fixed + scrollY;
    const far = Math.hypot(end.x - start.x, end.y - start.y);
    const lean = Math.max(-14, Math.min(14, (end.x - start.x) / 30));
    await tween(Math.min(900, 400 + far * 0.6), t => {
      end = position() ?? end;
      put({ ...arc(start, end, t), width: start.width + (end.width - start.width) * t }, false);
      squash(1 - 0.08 * Math.sin(Math.PI * t), 1 + 0.1 * Math.sin(Math.PI * t), lean * Math.sin(Math.PI * t));
    });
    buddy.classList.remove('air');
    settle();
    await tween(220, t => { const press = Math.sin(Math.PI * t) * 0.18; squash(1 + press * 0.7, 1 - press); });
    squash(1, 1);
    gaze(0, 0);
  }
  async function walk({ line: { left }, free }) {
    const x = left + me.offset;
    const stretch = free.find(([from, to]) => x >= from - 2 && x <= to + 2);
    if (!stretch || stretch[1] - stretch[0] < 24) return false;
    let goal = between(...stretch);
    if (Math.abs(goal - x) < 24) goal = x - stretch[0] > stretch[1] - x ? stretch[0] : stretch[1];
    goal = Math.max(x - 260, Math.min(x + 260, goal));
    const start = me.offset;
    gaze(Math.sign(goal - x) * 6, 0);
    buddy.classList.add('walk');
    await tween(Math.abs(goal - x) * 1000 / (me.width * 0.62), t => { if (!stale) { me.offset = start + (goal - x) * t; settle(); } });
    buddy.classList.remove('walk');
    gaze(0, 0);
    return true;
  }
  async function greet() {
    const mood = Math.random() < 0.5 ? 'wave' : 'cheer';
    buddy.classList.add(mood);
    if (mood === 'cheer') for (let i = 0; i < 2; i++) await tween(340, t => { drawing().style.transform = `translateY(${-16 * Math.sin(Math.PI * t)}%)`; });
    else await tween(1700, () => {});
    buddy.classList.remove(mood);
    squash(1, 1);
  }

  const resting = () => document.hidden || document.querySelector('dialog[open]') || document.activeElement?.matches('input, textarea, select') || buddy.matches(':has(:focus-visible)');
  /** Another place on the screen. He likes titles, and the place kept for him. */
  function elsewhere({ spots, blocks }) {
    let rooms = spots.filter(({ el }) => el !== me.spot.el).map(spot => room(spot, blocks)).filter(found => found && onScreen(found));
    const fresh = rooms.filter(({ spot }) => !last.includes(wayTo(spot.el).way.join()));
    if (fresh.length) rooms = fresh;
    // His first jump is for the title.
    if (!last.length) { const title = rooms.find(({ spot }) => spot.kind === 'title'); if (title) return title; }
    const weigh = ({ spot }) => ({ home: 4, title: 3, block: 1 })[spot.kind];
    let pick = Math.random() * rooms.reduce((sum, item) => sum + weigh(item), 0);
    return rooms.find(item => (pick -= weigh(item)) <= 0);
  }
  /** After the page moved: still on the screen, and in nobody's way? */
  async function check() {
    const seen = look();
    if (settle() && me.spot.kind !== 'ground') {
      const at = position();
      const mine = room(me.spot, seen.blocks);
      if (mine && onScreen({ line: { y: at.y }, width: me.width }) && (me.spot.kind === 'home' || mine.width >= me.width && mine.free.some(([from, to]) => at.x >= from - 3 && at.x <= to + 3))) return;
    }
    const goal = elsewhere(seen);
    if (goal) { await jump(goal); return; }
    if (me.spot.kind !== 'ground') await jump({ spot: ground, line: line(ground), width: sized('ground'), free: [[8, 8]] });
    settle();
    crouch(seen.blocks);
  }
  async function wander() {
    const seen = look();
    const luck = Math.random();
    const here = me.spot.kind === 'ground' ? undefined : room(me.spot, seen.blocks);
    if (here && luck < 0.45 && await walk(here)) return;
    if (here && luck < 0.6) { await greet(); return; }
    const goal = elsewhere(seen);
    if (goal) await jump(goal);
    else if (here) await walk(here);
  }

  async function live() {
    if (acting || pressed || held || !shown() || resting()) return;
    const now = performance.now();
    const moved = stale && now - changed > 350;
    // During a game he only watches.
    if (!moved && (stale || now < next || quiet.matches || document.querySelector('#view .play'))) return;
    acting = true;
    try {
      if (moved) { stale = false; await check(); } else await wander();
    } catch (error) {
      if (error !== caught) throw error;
    } finally {
      acting = false;
      next = performance.now() + between(3500, 8000);
    }
  }
  const touch = () => { stale = true; changed = performance.now(); if (!acting) settle(); };

  /** The walls he bounces off, on the screen. */
  const walls = () => ({ left: 0, right: pageWidth(), top: ceiling() - scrollY, bottom: floor() - scrollY });
  /** He turns around this point of his drawing, from 0 to 1 each way. */
  const pivot = (x, y) => { drawing().style.transformOrigin = `${x * 100}% ${y * 100}%`; };

  /** Lifted: he hangs from the pointer, and swings behind it. */
  function grab(event) {
    const { x, y, width } = drawn;
    const grip = { x: pressed.x - x, y: pressed.y - y };
    const hand = { id: event.pointerId, turn: 0, trail: [{ x: event.clientX, y: event.clientY, at: event.timeStamp }] };
    held = hand;
    buddy.classList.remove('low', 'air', 'walk', 'wave', 'cheer');
    buddy.classList.add('held');
    buddy.setPointerCapture(event.pointerId);
    pivot(grip.x / width, 1 + grip.y / (width * tall));
    gaze(0, 3);
    hand.move = ({ clientX, clientY, timeStamp }) => {
      hand.trail = [...hand.trail.filter(({ at }) => timeStamp - at < 90), { x: clientX, y: clientY, at: timeStamp }];
      const box = walls();
      put({ x: Math.max(box.left, Math.min(box.right - width, clientX - grip.x)), y: scrollY + Math.max(box.top + width * tall, Math.min(box.bottom, clientY - grip.y)), width }, true);
    };
    /** Its speed over the last instants, in pixels per second. Nothing once the pointer has stopped. */
    hand.speed = now => {
      const recent = hand.trail.filter(({ at }) => now - at < 90);
      if (recent.length < 2) return { vx: 0, vy: 0 };
      const [a, b] = [recent[0], recent.at(-1)];
      const seconds = Math.max(0.016, (b.at - a.at) / 1000);
      return { vx: limit((b.x - a.x) / seconds, 1700), vy: limit((b.y - a.y) / seconds, 1700) };
    };
    const swing = () => {
      if (held !== hand || hand.thrown) return;
      hand.turn += (limit(hand.speed(performance.now()).vx / 25, 38) - hand.turn) * 0.16;
      squash(1, 1, quiet.matches ? 0 : hand.turn);
      requestAnimationFrame(swing);
    };
    hand.move(event);
    swing();
  }

  /** On his feet again. */
  function land(spot, offset, width) {
    me = { spot, offset, width };
    held = undefined;
    buddy.classList.remove('held');
    settle();
  }
  /** Let go: he flies, bounces off the edges of the screen and off the blocks, and stops on the first one he meets slowly. */
  function toss(speed) {
    const hand = held;
    hand.thrown = true;
    const seen = look();
    if (quiet.matches) { squash(1, 1); pivot(0.5, 1); land(ground, drawn.x, sized('ground')); touch(); return; }
    const rooms = seen.spots.filter(({ kind }) => kind !== 'home').map(spot => room(spot, seen.blocks)).filter(found => found && onScreen(found));
    let body = { ...drawn, ...speed };
    let turn = hand.turn;
    // From now on he turns around his middle: he must not leap there.
    const [px, py] = drawing().style.transformOrigin.split(' ').map(part => parseFloat(part) / 100);
    const arm = { x: (0.5 - px) * body.width, y: (0.5 - py) * body.width * tall };
    const angle = turn * Math.PI / 180;
    body.x += arm.x * Math.cos(angle) - arm.y * Math.sin(angle) - arm.x;
    body.y += arm.x * Math.sin(angle) + arm.y * Math.cos(angle) - arm.y;
    pivot(0.5, 0.5);
    const usual = sized('ground');
    let shock = 0;
    let flat = false;
    let before;
    const stop = async (spot, offset, width) => {
      if (spot.el) { spot.way = wayTo(spot.el); last = [spot.way.way.join(), ...last].slice(0, 2); }
      const rest = turn - Math.round(turn / 360) * 360;
      acting = true;
      land(spot, offset, width);
      try {
        await tween(240, t => { const press = Math.sin(Math.PI * t) * 0.2; squash(1 + press * 0.7, 1 - press, rest * (1 - t)); });
        pivot(0.5, 1);
        squash(1, 1);
        gaze(0, 0);
      } catch (error) { if (error !== caught) throw error; }
      acting = false;
      next = performance.now() + between(2500, 5000);
      touch();
    };
    const frame = now => {
      // Caught again in the air.
      if (held !== hand) return;
      let left = Math.min(0.05, (now - (before ?? now)) / 1000);
      before = now;
      const box = walls();
      while (left > 0) {
        const step = Math.min(left, 1 / 120);
        left -= step;
        // Taken bigger beside the booster, he comes back to his usual size.
        const width = body.width + limit(usual - body.width, 260 * step);
        const old = { ...body, x: body.x + (body.width - width) / 2, width };
        body = fly(old, step, box);
        turn += body.vx * 0.42 * step;
        if (body.hit) { shock = Math.min(1, Math.hypot(old.vx, old.vy) / 1200); flat = body.hit !== 'side'; }
        if (body.hit === 'bottom' && Math.abs(body.vy) < 170) { stop(ground, body.x, body.width); return; }
        for (const place of body.vy > 0 && !body.hit ? rooms : []) {
          const y = place.line.y - scrollY;
          const x = body.x + (body.width - place.width) / 2;
          if (old.y > y + 0.5 || body.y < y || !place.free.some(([from, to]) => x >= from && x <= to)) continue;
          if (body.vy < 620) { stop(place.spot, x - place.line.left, place.width); return; }
          shock = Math.min(1, body.vy / 1200);
          flat = true;
          Object.assign(body, { y, vy: body.vy * -0.45, vx: body.vx * 0.8 });
          break;
        }
        shock *= Math.exp(-11 * step);
      }
      put({ ...body, y: body.y + scrollY }, true);
      squash(1 + shock * (flat ? 0.2 : -0.24), 1 + shock * (flat ? -0.24 : 0.2), turn);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  function listen() {
    let skip = false;
    buddy.addEventListener('pointerdown', event => {
      if (event.button || !event.isPrimary || (held && !held.thrown)) return;
      pressed = { x: event.clientX, y: event.clientY, id: event.pointerId };
      if (held) grab(event);
    });
    addEventListener('pointermove', event => {
      if (event.pointerId !== pressed?.id) return;
      if (held && !held.thrown) held.move(event);
      else if (Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) > 6) grab(event);
    });
    const release = event => {
      if (event.pointerId !== pressed?.id) return;
      pressed = undefined;
      if (!held || held.thrown) return;
      // The click that ends a throw is not a hug.
      skip = true;
      setTimeout(() => { skip = false; }, 50);
      toss(event.type === 'pointerup' ? held.speed(event.timeStamp) : { vx: 0, vy: 0 });
    };
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
    addEventListener('click', event => { if (skip) { event.preventDefault(); event.stopPropagation(); } }, true);
  }

  const start = () => {
    listen();
    me.width = sized('ground');
    // On the page of boosters he is already beside the booster. Elsewhere he jumps in from the bottom.
    const home = [...document.querySelectorAll('.boosty-spot')].find(el => el.offsetParent);
    if (home) { me = { spot: { kind: 'home', el: home, way: wayTo(home) }, offset: 0, width: sized('home') }; last = [me.spot.way.way.join()]; settle(); }
    else put({ x: 8, y: floor() + me.width * tall, width: me.width }, true);
    buddy.classList.add('here');
    if (!home) buddy.classList.add('low');
    next = performance.now() + 3000;
    if (!home) { stale = true; changed = performance.now(); }
    addEventListener('scroll', () => { stale = true; changed = performance.now(); }, { passive: true });
    addEventListener('resize', touch);
    // The timers of the page only write text.
    new MutationObserver(changes => { if (changes.some(({ addedNodes }) => [...addedNodes].some(node => node.nodeType === 1))) touch(); }).observe(document.getElementById('view'), { childList: true, subtree: true });
    new ResizeObserver(touch).observe(document.getElementById('view'));
    // His eyes follow the mouse.
    addEventListener('pointermove', event => {
      if (acting || held || event.pointerType !== 'mouse') return;
      const { left, top, width, height } = buddy.firstElementChild.getBoundingClientRect();
      const x = event.clientX - left - width / 2;
      const y = event.clientY - top - height * 0.4;
      const far = Math.hypot(x, y) || 1;
      gaze(Math.round(x / far * 6), Math.round(y / far * 4));
    }, { passive: true });
    setInterval(live, 200);
  };
  document.fonts.ready.then(start);
}
