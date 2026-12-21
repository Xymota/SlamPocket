// Choices kept in this browser.
const spoilerKey = 'slampocket-no-spoiler';
/** With this setting, the cards behind the front one stay black while a booster is opened. */
export const noSpoiler = () => localStorage.getItem(spoilerKey) === '1';
export const setNoSpoiler = on => localStorage.setItem(spoilerKey, on ? '1' : '0');
const pinKey = 'slampocket-mission-pin';
/** The mission in progress is shown on the page of boosters, unless the player hides it. */
export const pinned = () => localStorage.getItem(pinKey) !== '0';
export const setPinned = on => localStorage.setItem(pinKey, on ? '1' : '0');
