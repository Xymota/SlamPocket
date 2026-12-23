// Choices kept in this browser.
const spoilerKey = 'slampocket-no-spoiler';
/** With this setting, the cards behind the front one stay black while a booster is opened. */
export const noSpoiler = () => localStorage.getItem(spoilerKey) === '1';
export const setNoSpoiler = on => localStorage.setItem(spoilerKey, on ? '1' : '0');
const boostyKey = 'slampocket-boosty';
/** The size of Boosty on the pages, or « non » when he stays on his own page only. */
export const boostySizes = [['non', 'Désactivé'], ['petit', 'Petit'], ['normal', 'Normal'], ['grand', 'Grand']];
export const boostySize = () => boostySizes.find(([id]) => id === localStorage.getItem(boostyKey))?.[0] ?? 'normal';
export const setBoostySize = id => localStorage.setItem(boostyKey, id);
const pinsKey = 'slampocket-pins';
/** The former switch: every quest at once, shown unless the player hid them. */
const allPinsKey = 'slampocket-mission-pin';
/** The quests shown on the page of boosters, each objective pinned by the player. */
function pins() {
  try { return JSON.parse(localStorage.getItem(pinsKey)) ?? []; } catch { return []; }
}
export const isPinned = id => pins().includes(id);
/** Pins an objective, or takes its pin off. Returns whether it is pinned now. */
export function togglePin(id) {
  const list = pins();
  const on = !list.includes(id);
  localStorage.setItem(pinsKey, JSON.stringify(on ? [...list, id] : list.filter(item => item !== id)));
  return on;
}
/** Keeps the pins of before. Once for each game, the quests in progress that the former switch showed are pinned.
    Then a quest pinned as a whole becomes the pins of its objectives (`parts`), once it has some. */
export function startPins(running) {
  const first = localStorage.getItem(pinsKey) === null;
  const list = !first ? pins() : localStorage.getItem(allPinsKey) === '0' ? [] : running.map(({ id }) => id);
  const parts = new Map(running.map(quest => [quest.id, quest.parts]));
  const next = [...new Set(list.flatMap(id => (parts.get(id)?.length ? parts.get(id) : [id])))];
  if (first || next.join() !== list.join()) localStorage.setItem(pinsKey, JSON.stringify(next));
  localStorage.removeItem(allPinsKey);
}
