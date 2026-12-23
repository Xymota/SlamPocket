// What a player chooses for their profile: the back of the cards, the banner and the cards on show.
import { level,                      } from './catalog.js';
import { hasBack } from './partner.js';
import { roadOf } from './road.js';
                                        

/** The backs of the cards. Every player has the first three, and Boosty gives the others (`friendSteps` in src/partner.ts). The pictures are in src/assets/dos; keep the ids, players' choices use them. */
export const backs = [
  { id: 'wwe', name: 'Logo WWE', file: '001-wwe.png' },
  { id: 'raw', name: 'Raw', file: '127-raw.png' },
  { id: 'smackdown', name: 'SmackDown', file: '060-smackdown.png' },
  { id: 'cadeau', name: 'Paquet cadeau', file: '010-cadeau.png' },
  { id: 'cirque', name: 'Étoile de cirque', file: '083-cirque.png' },
  { id: 'diamants', name: 'Diamants', file: '251-diamants.png' },
];
/** The colours of a banner are in src/profile.css, under `.banner-<id>`. */
export const banners = [
  { id: 'raw', name: 'Rouge Raw' }, { id: 'smackdown', name: 'Bleu SmackDown' }, { id: 'nxt', name: 'Or NXT' },
  { id: 'ecw', name: 'Violet ECW' }, { id: 'nwo', name: 'Noir et blanc nWo' },
];
export const showcaseSize = 10;

                                                                           

export const backOf = (player        ) => backs.find(({ id }) => id === player.road?.profile?.back) ?? backs[0];
export const bannerOf = (player        ) => banners.find(({ id }) => id === player.road?.profile?.banner) ?? banners[0];

const has = (player        , id        ) => (player.cards[id] ?? 0) > 0;
/** The player's cards, the rarest first. With the same rarity, the one that falls least often. */
export const rarestCards = (player        , book      )         => Object.keys(player.cards)
  .filter(id => has(player, id)).map(id => book.byId.get(id)).filter(card => card !== undefined)
  .sort((a, b) => level(b) - level(a) || (a.rate ?? 1) - (b.rate ?? 1) || (b.stars ?? 0) - (a.stars ?? 0));
/** The cards chosen for the showcase that the player still has. */
export const chosenCards = (player        ) => (player.road?.profile?.cards ?? []).filter(id => has(player, id));
/** The cards on show: the chosen ones, or the rarest ones. */
export function showcaseOf(player        , book      )           {
  const chosen = chosenCards(player);
  return chosen.length ? chosen : rarestCards(player, book).slice(0, showcaseSize).map(card => card.id);
}

export const profileCommands = ['profile-back', 'profile-banner', 'profile-cards'];

export function actProfile(player        , command                                                 , book      )           {
  const road = roadOf(player);
  if (command.type === 'profile-back') {
    const back = backs.find(({ id }) => id === command.id);
    if (!back || !hasBack(player, back.id)) throw Error('Ce dos de carte n’est pas disponible.');
    road.profile = { ...road.profile, back: back.id };
    return [];
  }
  if (command.type === 'profile-banner') {
    const banner = banners.find(({ id }) => id === command.id);
    if (!banner) throw Error('Cette bannière n’est pas disponible.');
    road.profile = { ...road.profile, banner: banner.id };
    return [];
  }
  // An empty list goes back to the rarest cards.
  const cards = command.moves;
  if (!Array.isArray(cards) || cards.length > showcaseSize || new Set(cards).size !== cards.length
    || !cards.every(id => typeof id === 'string' && book.byId.has(id) && has(player, id))) {
    throw Error(`Choisis jusqu’à ${showcaseSize} cartes différentes de ta collection.`);
  }
  road.profile = { ...road.profile, cards };
  return [];
}
