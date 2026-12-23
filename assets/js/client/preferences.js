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
/** The quests shown on the page of boosters, each one pinned by the player. */
function pins() {
  try { return JSON.parse(localStorage.getItem(pinsKey)) ?? []; } catch { return []; }
}
export const isPinned = id => pins().includes(id);
/** Pins a quest, or takes its pin off. Returns whether it is pinned now. */
export function togglePin(id) {
  const list = pins();
  const on = !list.includes(id);
  localStorage.setItem(pinsKey, JSON.stringify(on ? [...list, id] : list.filter(item => item !== id)));
  return on;
}
/** Once for each game: the quests in progress that the former switch showed keep their pin. */
export function startPins(running) {
  if (localStorage.getItem(pinsKey) !== null) return;
  localStorage.setItem(pinsKey, JSON.stringify(localStorage.getItem(allPinsKey) === '0' ? [] : running));
  localStorage.removeItem(allPinsKey);
}
