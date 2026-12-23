// The colours of the road: one for each event, one for each WrestleMania. An event keeps its colour from one year to the next.

/** By the name written on the badge of the arena. */
const EVENTS = {
  Backlash: '#e8352e', Judgment: '#7c5cff', ONS: '#e0337a', Vengeance: '#d8a516', 'The Bash': '#3568ff', SummerSlam: '#ff8a1f',
  Unforgiven: '#b84be0', 'No Mercy': '#14b8a6', Cyber: '#9bd13a', Survivor: '#2f7bff', Armageddon: '#ff5a1f', Rumble: '#8b5cf6',
  'No Way Out': '#22b573', Champions: '#e3b51b', Clash: '#e3b51b', Extreme: '#8fce2b', Breaking: '#14b8a6', HIAC: '#d61f3c',
  Bragging: '#f0508c', TLC: '#f2d024', Chamber: '#7fb0cc', Limit: '#12b5cb', 'Fatal 4-Way': '#e5484d', MITB: '#25b85a',
  Capitol: '#4f7cff', Payback: '#ef5da8', Battle: '#c08a45', Fastlane: '#19c3e6', Roadblock: '#ff6b35', Fire: '#ff4d1c',
  Greatest: '#1faa59', 'Show-Down': '#c084fc', ShowDown: '#c084fc', Evolution: '#f06bd0', Jewel: '#1fc7a0', Stomping: '#b9803f',
  Horror: '#7bd12f', WrestleMania: '#e3b51b',
};

/** The hidden badges and the former arenas take the colour of their drawing. */
const DRAWINGS = {
  flame: '#ff5a1f', trophy: '#e3b51b', crown: '#e3b51b', clover: '#25b85a', heart: '#f0508c', zap: '#f2d024', skull: '#8fce2b',
  shield: '#2f7bff', swords: '#14b8a6', hammer: '#c08a45', megaphone: '#ff8a1f', users: '#8b5cf6', 'grid-3x3': '#7fb0cc',
  briefcase: '#25b85a', 'badge-dollar-sign': '#1fc7a0', sparkles: '#f06bd0', award: '#19c3e6', bell: '#b84be0', bomb: '#ff5a1f',
};
const OTHERS = ['#e8352e', '#7c5cff', '#19c3e6', '#ff8a1f', '#25b85a', '#f0508c', '#3568ff', '#9bd13a'];

/** The colour of a badge, always the same one for the same badge. */
export function badgeColor({ badge = '', icon }) {
  if (EVENTS[badge]) return EVENTS[badge];
  if (DRAWINGS[icon]) return DRAWINGS[icon];
  let sum = 0;
  for (const char of badge) sum += char.codePointAt(0);
  return OTHERS[sum % OTHERS.length];
}

const WRESTLEMANIAS = {
  'WrestleMania XXIV': '#ff8a1f', 'WrestleMania 25': '#3568ff', 'WrestleMania XXVI': '#e0532e', 'WrestleMania XXVII': '#d61f3c',
  'WrestleMania XXVIII': '#12b5cb', 'WrestleMania 29': '#2f7bff', 'WrestleMania XXX': '#8b5cf6', 'WrestleMania 31': '#e8352e',
  'WrestleMania 32': '#4f7cff', 'WrestleMania 33': '#19a7e0', 'WrestleMania 34': '#b84be0', 'WrestleMania 35': '#f0508c',
  'WrestleMania 36': '#14b8a6', 'WrestleMania 37': '#22b573',
};
/** The colour of a road, and of the strap of its belt. */
export const roadColor = wrestlemania => WRESTLEMANIAS[wrestlemania] ?? '#e4002b';
