import { arcadeClaim, judge, openGames, ringQuiz } from './arcade.js';
import { level,                      } from './catalog.js';
import { cena, isTedJr as tedJr, kind, legendSeries, rareOnes, rareStar, star,                         } from './champions.js';
import { addBonus, beltTitle, claimOf, currentRoute, hasBadge, missionDone, roadOf, routeBadges, routeDone, routes, won,            } from './road.js';
                                        
import { laterSecrets } from './secret-roads.js';

// The secret quests of the roads, one after each arena, then a bonus once the belt is won (2008 and 2009 validated by the player on 21 December 2026).
// Each one: a mystery sentence, a way to find it, a mission with cards of the road's edition, a hidden badge, then a title, energy or an object.
                                                                           
                      
                                                                        
                                
               
                                                                                                 
                
                   
                                                                                           
                                                                                 
                                                                           
                                                                                                               
                                
                                                                                                
                    
  
/** What reveals a secret from 2012 on: an event of the game, and a test on it. */
                      
                                                                                                                             
                                       
                                                                       
                                 
                                  
                 
                                                           
                   
                                                             
                                                  
  
/** The counters of the days, kept for the secrets from 2012 on. */
                     
                                                                                                                           
                                                            
                                               
                                                                                  
                                    
                                      
  
                                     
                       
                                                                                                                  
                                                                                                                        
                                                           
                                                                                                                                       
                                                                                         
                                                                                                                            
  

export const roadOfYear = (year        ) => routes.find(route => route.year === year) ;
/** Missions count only the cards of the road's edition, like the arenas. */
const inRoad = (year        ) => (...parts        )          =>
  parts.map(part => ({ ...part, match: card => roadOfYear(year).editions.includes(card.edition) && part.match(card) }));
const cards = inRoad(2008);
const cards2009 = inRoad(2009);
const cards2010 = inRoad(2010);
const cards2011 = inRoad(2011);
const exactly = (subject        , label = `carte ${subject}`)       => ({ need: 1, label, match: card => card.subject === subject });
const braggingMission = (series        ) => cards2010(kind(`cartes ${series}`, series, 6), star('Bragging Rights'));
const named = (label        , text        )       => ({ need: 1, label: `carte ${label}`, match: card => card.subject.includes(text) });
const voteMission = (name        ) => cards(star(name), star('Batista'), star('Undertaker'));

export const items                                                                                            = {
  briefcase: { name: 'La mallette', icon: 'briefcase', text: 'Elle valide une mission d’arène au choix, une seule fois.' },
  key: { name: 'La clé rouillée', icon: 'key-round', text: 'Elle ouvre une porte en acier, après la dixième arène.', opens: 'cell', used: 'Elle a ouvert Hell in a Cell.' },
  urn: { name: 'L’urne', icon: 'amphora', text: 'Quelqu’un la réclamera, une fois la ceinture gagnée.', opens: 'unbeaten', used: 'Elle a réveillé L’invaincu.' },
  'briefcase-2009': { name: 'La mallette de Punk', icon: 'briefcase', text: 'Elle valide une mission d’arène de la route 2009, une seule fois.' },
  bell: { name: 'La cloche', icon: 'bell', text: 'Elle sonnera une fois la ceinture de 2009 gagnée.', opens: '2009-unbeaten', used: 'Elle a sonné pour le 17-0.' },
};

export const secrets           = [
  {
    id: 'briefcase', name: 'La mallette de Kennedy', badge: 'Cash-in', icon: 'briefcase', year: 2008, after: 1, phrase: 'Une mallette a changé de mains en coulisses…',
    mission: cards(star('Mr. Kennedy'), star('Edge'), named('Money in the Bank Briefcase', 'Money in the Bank')), reward: { item: 'briefcase' },
  },
  {
    id: 'boss', name: 'La limousine', badge: 'Le patron', icon: 'badge-dollar-sign', year: 2008, after: 2, phrase: 'Une limousine a explosé devant l’arène…',
    mission: cards(star('Jim Ross'), star('Jerry Lawler'), star('Theodore Long'), rareOnes(3)), reward: { energy: 10 },
  },
  {
    id: 'ecw', name: 'ECW', badge: 'ECW', icon: 'flame', year: 2008, after: 3, phrase: 'Une foule hurle trois lettres…',
    mission: cards(
      { ...kind('cartes ECW dans un même booster', 'ECW', 3), note: 'Règle extrême : recycler une carte ECW remet la quête à zéro', pack: true },
      star('Tommy Dreamer'), star('CM Punk'), star('ECW Championship'),
    ),
    reward: { title: 'Extrême', energy: 10 },
  },
  {
    id: 'champions', name: 'La nuit des champions', badge: 'Ceintures', icon: 'trophy', year: 2008, after: 4, phrase: 'Ce soir, toutes les ceintures sont en jeu…',
    mission: cards(star('WWE Championship'), star('World Heavyweight Championship'), kind('cartes Champion', 'Champion', 3)), reward: { title: 'Champion des champions' },
  },
  {
    id: 'giants', name: 'Les géants', badge: 'Les géants', icon: 'hammer', year: 2008, after: 5, phrase: 'Le sol tremble sous trois géants…',
    mission: cards(star('The Great Khali', 2), star('Big Show'), star('Mark Henry')), reward: { energy: 10 },
  },
  {
    id: 'under-ring', name: 'Sous le ring', badge: 'Hornswoggle', icon: 'clover', year: 2008, after: 6, phrase: 'Le fils caché du patron vit là où personne ne regarde…',
    mission: cards(star('Hornswoggle'), star('Finlay'), star('Finlay & Hornswoggle')), reward: { item: 'key' },
  },
  {
    id: 'casket', name: 'Le cercueil', badge: 'Cercueil', icon: 'bell', year: 2008, after: 7, phrase: 'Une cloche sonne dans le noir…',
    mission: cards(star('Undertaker'), star('Kane'), star('Kane & Undertaker')), reward: { item: 'urn' },
  },
  {
    id: 'injured', name: 'Le champion blessé', badge: 'Legend Killer', icon: 'worm', year: 2008, after: 8, phrase: 'Le champion est tombé, la ceinture est vacante…',
    mission: cards(star('Randy Orton', 2), star('WWE Championship'), kind('carte Légende', legendSeries, 1)), reward: { title: 'Tueur de légendes' },
  },
  {
    id: 'vote', name: 'Le vote du public', badge: 'Le vote', icon: 'megaphone', year: 2008, after: 9, phrase: 'Les fans choisissent l’arbitre…',
    mission: voteMission('Steve Austin'),
    choice: [
      { label: 'Stone Cold Steve Austin', badge: 'Stone Cold', mission: voteMission('Steve Austin') },
      { label: 'JBL', badge: 'JBL', mission: voteMission('JBL') },
    ],
    reward: { title: 'La voix du public' },
  },
  {
    id: 'cell', name: 'Hell in a Cell', badge: 'La cellule', icon: 'grid-3x3', year: 2008, after: 10, phrase: 'Vingt pieds d’acier, une seule porte…',
    mission: cards(star('Batista'), star('Undertaker'), star('Edge')), reward: { energy: 10 },
  },
  {
    id: 'excuse', name: 'Excuse me !', badge: 'Excuse me', icon: 'volume-2', year: 2008, after: 11, phrase: '« Excuse me ! » résonne dans toute l’arène…',
    mission: cards(star('Vickie Guerrero'), star('Edge'), star('Curt Hawkins & Zack Ryder')), reward: { title: 'La Familia' },
  },
  {
    id: 'thirty', name: 'Numéro 30', badge: 'Numéro 30', icon: 'users', year: 2008, after: 12, phrase: 'Numéro 30… ce n’est pas possible !',
    mission: cards(rareStar('John Cena'), kind('cartes Champion', 'Champion', 2)), reward: { energy: 20 },
  },
  {
    // The completion bonus: no mission, only the reward. Its sentence comes with the last badge, the secret with the belt.
    id: 'unbeaten', name: 'L’invaincu', badge: '16-0', icon: 'shield', year: 2008, after: 13, phrase: 'Il n’a jamais perdu ce soir-là…',
    mission: [], reward: { title: 'L’Invaincu' },
  },
  // 2009, the road to WrestleMania 25.
  {
    id: '2009-briefcase', name: 'La mallette de Punk', badge: 'Cash-in', icon: 'briefcase', year: 2009, after: 1, phrase: 'Il garde sa mallette depuis WrestleMania, il attend son heure…',
    mission: cards2009(star('CM Punk', 2), star('Edge'), star('World Heavyweight Championship')), reward: { item: 'briefcase-2009' },
  },
  {
    id: '2009-tlc', name: 'TLC', badge: 'TLC', icon: 'swords', year: 2009, after: 2, phrase: 'Le perdant quitte la WWE…',
    mission: cards2009(star('TLC Match'), star('Table'), star('Ladder'), star('Steel Chair')), reward: { title: 'TLC' },
  },
  {
    id: '2009-draft', name: 'Le Draft', badge: 'Draft', icon: 'shuffle', year: 2009, after: 3, phrase: 'Ce soir, chacun peut changer de camp…',
    mission: cards2009(kind('cartes Raw', 'Raw', 3), kind('cartes SmackDown', 'SmackDown', 3), kind('cartes ECW', 'ECW', 3)), reward: { energy: 10 },
  },
  {
    id: '2009-sons', name: 'Les fils', badge: 'Legacy', icon: 'crown', year: 2009, after: 4, phrase: 'Trois fils marchent dans les pas de leur père…',
    mission: cards2009(star('Cody Rhodes & Ted DiBiase'), star('Dusty Rhodes'), star('Million Dollar Man'), star('Bob Orton')), reward: { title: 'L’Héritier' },
  },
  {
    id: '2009-wedding', name: 'Le mariage', badge: 'Le mariage', icon: 'heart', year: 2009, after: 5, phrase: 'Une vidéo passe sur l’écran géant en pleine cérémonie…',
    mission: cards2009(star('Edge'), star('Alicia Fox'), star('Triple H')), reward: { title: 'Garçon d’honneur' },
  },
  {
    id: '2009-scramble', name: 'Le Scramble', badge: 'Scramble', icon: 'zap', year: 2009, after: 6, phrase: 'Cinq hommes, une ceinture, et le champion change toutes les cinq minutes…',
    mission: cards2009(kind('cartes Champion', 'Champion', 5)), reward: { energy: 10 },
  },
  {
    id: '2009-ladder', name: 'L’échelle', badge: 'Ladder', icon: 'arrow-up', year: 2009, after: 7, phrase: 'Un coup de montre en plein visage…',
    mission: cards2009(star('Chris Jericho', 2), star('Shawn Michaels'), star('Ladder')), reward: { title: 'Y2J' },
  },
  {
    id: '2009-glamarella', name: 'Glamarella', badge: 'Glamarella', icon: 'sparkles', year: 2009, after: 8, phrase: 'Un Italien et une Glamazone, main dans la main…',
    mission: cards2009(star('Santino Marella'), star('Beth Phoenix', 2), star('Intercontinental Championship')), reward: { title: 'Glamarella' },
  },
  {
    id: '2009-casket', name: 'Le cercueil du géant', badge: 'Casket', icon: 'skull', year: 2009, after: 9, phrase: 'Le géant a mis le Phénomène KO…',
    mission: cards2009(star('Big Show'), star('Undertaker'), star('Casket Match'), star('Ring Bell')), reward: { item: 'bell' },
  },
  {
    id: '2009-slammy', name: 'Les Slammy', badge: 'Slammy', icon: 'award', year: 2009, after: 10, phrase: 'Ce soir, on remet les trophées de l’année…',
    mission: cards2009(star('Slammy Award'), kind('carte Pay Per View', 'Pay Per View', 1), kind('cartes Légende', legendSeries, 2)), reward: { title: 'Lauréat' },
  },
  {
    id: '2009-punt', name: 'Le coup de pied', badge: 'Punt', icon: 'bomb', year: 2009, after: 11, phrase: 'Un coup de pied, et le patron ne se relève pas…',
    mission: cards2009(rareStar('Randy Orton'), star('Cody Rhodes & Ted DiBiase'), star('Royal Rumble')), reward: { energy: 20 },
  },
  {
    id: '2009-santina', name: 'Miss WrestleMania', badge: 'Santina', icon: 'flower-2', year: 2009, after: 12, phrase: 'La gagnante a de drôles de sourcils…',
    mission: cards2009(star('Santino Marella'), kind('cartes Diva', 'Diva', 3)), reward: { title: 'Miss WrestleMania' },
  },
  {
    id: '2009-unbeaten', name: 'Le plus grand match', badge: '17-0', icon: 'shield', year: 2009, after: 13, phrase: 'Deux légendes, un seul soir, et la série continue…',
    mission: [], reward: { title: 'Mr. WrestleMania' },
  },
  // 2010, the road to WrestleMania XXVI: varied ways to find them, asked for by the player.
  {
    id: '2010-hart', name: 'La Hart Dynasty', badge: 'Hart', icon: 'heart', year: 2010, after: 1, phrase: 'Une famille du Canada veut rendre son nom au catch…',
    mission: cards2010(star('David Hart Smith & Tyson Kidd'), star('Natalya'), star('British Bulldog')), reward: { title: 'Membre de la famille' },
  },
  {
    id: '2010-extreme', name: 'Extreme Rules', badge: 'Extreme', icon: 'flame', year: 2010, after: 2, phrase: 'Ce soir, tout est permis…',
    mission: cards2010(kind('objets de combat', 'Prop', 5), exactly('Extreme Rules')), reward: { title: 'Hardcore', energy: 10 },
  },
  {
    id: '2010-trump', name: 'Le milliardaire', badge: 'You’re fired', icon: 'badge-dollar-sign', year: 2010, after: 3, phrase: 'Un milliardaire vient d’acheter Raw…',
    mission: cards2010(kind('cartes General Manager', 'General Manager', 2), star('Michael Cole'), star('Jerry Lawler')), reward: { coins: 1000, title: 'Le milliardaire' },
  },
  {
    id: '2010-gm', name: 'Le General Manager', badge: 'GM', icon: 'megaphone', year: 2010, after: 4, phrase: 'Cette semaine, c’est toi le General Manager…',
    mission: cards2010(kind('cartes Légende', legendSeries, 2), star('Microphone')), reward: { title: 'General Manager' },
  },
  {
    id: '2010-bella', name: 'Twin Magic', badge: 'Bella', icon: 'users', year: 2010, after: 5, phrase: 'Deux sœurs, une seule sur le ring… ou pas ?',
    mission: cards2010(
      { need: 2, label: 'Brie Bella et Nikki Bella dans un même booster', pack: true, match: card => ['Brie Bella', 'Nikki Bella'].includes(card.subject) },
      star('Divas Championship'),
    ),
    reward: { title: 'Twin Magic' },
  },
  {
    id: '2010-breaking', name: 'Breaking Point', badge: 'Breaking', icon: 'hand', year: 2010, after: 6, phrase: 'Ce soir, on gagne par soumission…',
    mission: cards2010({ need: 3, label: 'cartes avec une défense de 85 ou plus', match: card => Number(card.stats?.defense) >= 85 }, star('John Cena')),
    reward: { title: 'Never Give Up' },
  },
  {
    id: '2010-dx', name: 'D-Generation X', badge: 'DX', icon: 'x', year: 2010, after: 7, phrase: 'Deux mots, peints en vert sur le mur…',
    mission: cards2010(star('Triple H', 2), star('Hornswoggle'), kind('cartes Tag Team', 'Tag Team', 2), star('Hell in a Cell Match')), reward: { title: 'Dégénéré' },
  },
  {
    id: '2010-bragging', name: 'Bragging Rights', badge: 'Bragging', icon: 'swords', year: 2010, after: 8, phrase: 'Raw contre SmackDown, pour la fierté…',
    mission: braggingMission('Raw'),
    choice: [
      { label: 'Raw', badge: 'Raw', title: 'Fierté de Raw', mission: braggingMission('Raw') },
      { label: 'SmackDown', badge: 'SmackDown', title: 'Fierté de SmackDown', mission: braggingMission('SmackDown') },
    ],
    reward: {},
  },
  {
    id: '2010-jerishow', name: 'Jeri-Show', badge: 'Jeri-Show', icon: 'medal', year: 2010, after: 9, phrase: 'Le plus grand et le plus bavard, champions ensemble…',
    mission: cards2010(star('Chris Jericho'), star('Big Show'), star('World Tag Team Championship'), star('WWE Tag Team Championship')), reward: { energy: 10 },
  },
  {
    id: '2010-sheamus', name: 'Le Celtic Warrior', badge: 'Brogue Kick', icon: 'clover', year: 2010, after: 10, phrase: 'Un Irlandais pâle passe un champion à travers une table…',
    mission: cards2010({ need: 1, label: 'carte Sheamus Épique', match: card => card.subject === 'Sheamus' && card.rarity === 'Épique' }, exactly('Table'), star('TLC: Tables')),
    reward: { title: 'Celtic Warrior' },
  },
  {
    id: '2010-ses', name: 'Straight Edge', badge: 'SES', icon: 'shield', year: 2010, after: 11, phrase: 'Il promet de te sauver, à condition de tout abandonner…',
    mission: cards2010(star('CM Punk', 2), star('Luke Gallows'), star('Serena')), reward: { title: 'Straight Edge' },
  },
  {
    id: '2010-chamber', name: 'La Chambre', badge: 'Chamber', icon: 'grid-3x3', year: 2010, after: 12, phrase: 'Six hommes, quatre capsules, une seule porte de sortie…',
    mission: cards2010(exactly('Elimination Chamber Match'), exactly('Elimination Chamber'), { need: 2, label: 'cartes 5 étoiles', match: card => card.stars === 5 }),
    reward: { energy: 20 },
  },
  {
    id: '2010-unbeaten', name: 'La carrière contre la série', badge: '18-0', icon: 'shield', year: 2010, after: 13, phrase: 'Si l’un gagne, l’autre s’en va pour toujours…',
    mission: [], reward: { title: 'La carrière contre la série' },
  },
  // 2011, the road to WrestleMania XXVII (validated by the player on 21 December 2026).
  {
    id: '2011-gm', name: 'Le GM anonyme', badge: 'GM anonyme', icon: 'laptop', year: 2011, after: 1, phrase: 'Un ordinateur portable vient de biper…',
    mission: cards2011(exactly('Hornswoggle'), exactly('Josh Mathews'), kind('cartes Raw', 'Raw', 2)), reward: { title: 'Ahem…' },
  },
  {
    id: '2011-nexus', name: 'The Nexus', badge: 'Nexus', icon: 'users', year: 2011, after: 2, phrase: 'Sept recrues envahissent le ring et détruisent tout…',
    mission: cards2011(exactly('Wade Barrett'), exactly('Justin Gabriel & Heath Slater'), exactly('David Otunga & Michael McGillicutty'), exactly('Darren Young')),
    reward: { title: 'Nexus', energy: 10 },
  },
  {
    id: '2011-million', name: 'Le Million Dollar Man', badge: 'Million $', icon: 'badge-dollar-sign', year: 2011, after: 3, phrase: 'Tout le monde a un prix…',
    mission: cards2011(exactly('Ted DiBiase'), exactly('"The Million Dollar Man" Ted DiBiase'), exactly('Maryse')), reward: { coins: 750, title: 'Tout le monde a un prix' },
  },
  {
    id: '2011-team', name: 'Team WWE', badge: 'Team WWE', icon: 'handshake', year: 2011, after: 4, phrase: 'Sept contre sept, et un invité surprise…',
    mission: cards2011(star('John Cena'), exactly('Edge'), exactly('R-Truth'), exactly('John Morrison'), exactly('Daniel Bryan'), exactly('SummerSlam')),
    reward: { title: 'Team WWE', energy: 15 },
  },
  {
    id: '2011-brothers', name: 'Les frères de la destruction', badge: 'Brothers', icon: 'skull', year: 2011, after: 5, phrase: 'Qui a attaqué le Phénom ? Son frère jure qu’il le trouvera…',
    mission: cards2011(exactly('Kane'), exactly('Undertaker'), exactly('Paul Bearer'), exactly('Hell in a Cell')), reward: { title: 'Big Red Monster' },
  },
  {
    id: '2011-armband', name: 'Le brassard', badge: 'Brassard', icon: 'hand', year: 2011, after: 6, phrase: 'Un brassard noir au bras du pire ennemi de la Nexus…',
    mission: cards2011(star('John Cena'), exactly('Wade Barrett'), exactly('Steel Chair'), exactly('Survivor Series')), reward: { title: 'Rise Above Hate' },
  },
  {
    id: '2011-miz', name: 'Really? Really?', badge: 'Awesome', icon: 'sparkles', year: 2011, after: 7, phrase: 'Parce qu’il est le Miz… et qu’il est génial !',
    mission: cards2011({ ...exactly('The Miz', 'cartes The Miz'), need: 2 }, exactly('Alex Riley'), exactly('WWE Money in the Bank Briefcase'), exactly('WWE Championship')),
    reward: { title: 'Awesome', energy: 10 },
  },
  {
    id: '2011-tlc', name: 'Tables, échelles et chaises', badge: 'TLC', icon: 'swords', year: 2011, after: 8, phrase: 'Des tables, des échelles, des chaises… et un opportuniste.',
    mission: cards2011(exactly('Edge'), exactly('Table'), exactly('Ladder'), exactly('Steel Chair'), exactly('TLC Match')), reward: { title: 'Rated-R Superstar' },
  },
  {
    id: '2011-usos', name: 'Les Usos', badge: 'Usos', icon: 'users', year: 2011, after: 9, phrase: 'Deux frères samoans, une seule tête…',
    mission: cards2011(exactly('Jimmy Uso'), exactly('Jey Uso'), exactly('Tamina'), exactly('The Usos')), reward: { title: 'Uce' },
  },
  {
    id: '2011-rumble', name: 'Le Rumble à 40', badge: '40', icon: 'trophy', year: 2011, after: 10, phrase: 'Quarante hommes, un seul vainqueur… et Santino y a cru.',
    mission: cards2011(exactly('Alberto Del Rio'), exactly('Ricardo Rodriguez'), exactly('Santino Marella'), exactly('Royal Rumble')), reward: { title: 'Destino', energy: 20 },
  },
  {
    id: '2011-rock', name: 'Finally…', badge: 'Finally', icon: 'crown', year: 2011, after: 11, phrase: 'Après sept ans, quelqu’un revient enfin à la maison…',
    mission: cards2011({ ...exactly('The Rock', 'cartes The Rock'), need: 2 }, star('John Cena'), exactly('WrestleMania XXVII')), reward: { title: 'The People’s Champ' },
  },
  {
    id: '2011-austin', name: 'Austin 3:16', badge: 'Stunner', icon: 'zap', year: 2011, after: 12, phrase: 'Un arbitre spécial, deux bières et un commentateur insupportable…',
    mission: cards2011(exactly('Michael Cole'), exactly('Jerry "The King" Lawler'), exactly('Stone Cold Steve Austin'), exactly('Announcers Table')),
    reward: { title: 'Austin 3:16', energy: 20 },
  },
  {
    id: '2011-unbeaten', name: 'Sans aucune limite', badge: '19-0', icon: 'shield', year: 2011, after: 12, phrase: 'Le Roi des Rois face au Phénom, sans règles ni disqualification…',
    mission: [], reward: { title: 'No Holds Barred' },
  },
  ...laterSecrets,
];
const byId = new Map(secrets.map(secret => [secret.id, secret]));
/** The completion bonus of each road, with what it waits for besides the other secrets and the belt. */
const finals                                          = [
  ['unbeaten', player => hasItem(player, 'urn')],
  ['2009-unbeaten', player => hasItem(player, 'bell')],
  ['2010-unbeaten', player => secretWon(player, byId.get('2010-dx') )],
  ['2011-unbeaten', player => secretWon(player, byId.get('2011-brothers') )],
];
for (const secret of laterSecrets.filter(secret => secret.requires)) finals.push([secret.id, player => secretWon(player, byId.get(secret.requires ) )]);
export const secretsOf = (route       ) => secrets.filter(secret => secret.year === route.year);
/** The secrets of the first version, kept on the profile of those who won them: they belong to other years. */
export const formerSecrets = [
  { id: 'legacy', name: 'L’héritage', badge: 'Legacy', icon: 'crown', title: 'L’Héritier' },
  { id: 'miss', name: 'Miss WrestleMania', badge: 'Santina', icon: 'flower-2', title: 'Miss WrestleMania' },
  { id: 'dx', name: 'D-Generation X', badge: 'DX', icon: 'x', title: 'Dégénéré' },
];
/** Missions written on 21 December 2026: a secret in progress from before starts its mission again. */
const version = 2;

export const secretClaim = (secret                ) => 'hidden:' + secret.id;
export const secretWon = (player        , secret                ) => won(player, secretClaim(secret));
/** The sentence is visible, but the secret is still to be found. */
export const isOpen = (player        , id        ) => {
  const secret = byId.get(id) ;
  return routeBadges(player, roadOfYear(secret.year)) >= secret.after && !player.road?.secrets?.[id];
};
export const hasItem = (player        , item      ) => secrets.some(secret => secret.reward.item === item && secretWon(player, secret))
  && !(item === 'briefcase' ? player.road?.caseUsed : player.road?.used?.includes(item));
/** The briefcase the next arena can use, as a function that spends it: the one of the road first, then the one of 2008 anywhere. */
export function caseFor(player        )                           {
  if (currentRoute(player)?.year === 2009 && hasItem(player, 'briefcase-2009')) return () => { (roadOf(player).used ??= []).push('briefcase-2009'); };
  if (hasItem(player, 'briefcase')) return () => { roadOf(player).caseUsed = true; };
}

/** The mission of a secret that was found. Undefined while the player has a choice to make. */
export function secretMission(player        , secret        )                      {
  if (!secret.choice) return secret.mission;
  const chosen = player.road?.secrets?.[secret.id]?.choice;
  return chosen === undefined ? undefined : secret.choice[chosen].mission;
}
export const secretDone = (player        , secret        ) => {
  const mission = secretMission(player, secret);
  return Boolean(mission) && missionDone(mission , player.road?.secrets?.[secret.id]?.have);
};
/** The title a secret gives: the choice can name it. */
export function secretTitle(player        , secret        ) {
  const chosen = player.road?.secrets?.[secret.id]?.choice;
  return (chosen === undefined ? undefined : secret.choice?.[chosen]?.title) ?? secret.reward.title;
}
/** The secret as its badge shows it: the choice can name the badge. */
export function secretFace(player        , secret        )         {
  const chosen = player.road?.secrets?.[secret.id]?.choice;
  const badge = chosen === undefined ? undefined : secret.choice?.[chosen]?.badge;
  return badge ? { ...secret, badge } : secret;
}

function find(player        , id        ) {
  if (!isOpen(player, id)) return;
  (roadOf(player).secrets ??= {})[id] = { have: byId.get(id) .mission.map(() => 0), v: version };
}
const owns = (player        , book      , match                         ) =>
  Object.keys(player.cards).some(id => player.cards[id] > 0 && book.byId.has(id) && match(book.byId.get(id) ));

/** Finds the secrets that only depend on what the player has. */
export function discover(player        , book      ) {
  // A secret in progress from the first version starts again with its new mission.
  for (const [id, state] of Object.entries(player.road?.secrets ?? {})) {
    const secret = byId.get(id);
    if (!secret || secretWon(player, secret) || state.v === version) continue;
    state.v = version;
    state.have = secret.mission.map(() => 0);
    if (state.choice !== undefined && !secret.choice?.[state.choice]) delete state.choice;
  }
  const has = (name        ) => owns(player, book, card => card.subject.includes(name));
  if (player.coins >= 5000) find(player, 'boss');
  if (['The Great Khali', 'Big Show', 'Mark Henry'].every(has)) find(player, 'giants');
  find(player, 'vote');
  if (hasItem(player, 'key')) find(player, 'cell');
  if (has('Cody Rhodes') && owns(player, book, tedJr) && has('Randy Orton')) find(player, '2009-sons');
  if (has('Santino Marella') && has('Beth Phoenix')) find(player, '2009-glamarella');
  if (Object.keys(player.cards).filter(id => player.cards[id] > 0 && book.byId.get(id)?.subject.includes('Randy Orton')).length >= 3) find(player, '2009-punt');
  const copies = (name        ) => Object.keys(player.cards).some(id => player.cards[id] >= 2 && book.byId.get(id)?.subject.includes(name));
  if (Object.keys(player.cards).some(id => player.cards[id] >= 2 && book.byId.get(id)?.series === 'Diva')) find(player, '2010-bella');
  find(player, '2010-bragging');
  if (copies('Chris Jericho') && copies('Big Show')) find(player, '2010-jerishow');
  if (player.road?.title === 'Nexus') find(player, '2011-armband');
  // 2011: one card of each series of the edition (the Limited Edition apart), then 40 wrestlers.
  const edition = book.byEdition.get('2011-rumble') ?? [];
  const mine = edition.filter(card => (player.cards[card.id] ?? 0) > 0);
  const kinds = new Set(edition.map(card => card.series).filter(series => series !== 'Limited Edition'));
  if ([...kinds].every(series => mine.some(card => card.series === series))) find(player, '2011-tlc');
  if (new Set(mine.filter(isWrestler).map(card => card.subject)).size >= 40) find(player, '2011-rumble');
  fire(player, 'own', { book });
  fire(player, 'title');
  for (const [id, waits] of finals) {
    const { year } = byId.get(id) ;
    const others = secrets.filter(secret => secret.year === year && secret.id !== id);
    if (waits(player) && routeDone(player, roadOfYear(year)) && others.every(secret => secretWon(player, secret))) find(player, id);
  }
}

const parisHour = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' });
const isBelt = (card      ) => ['Titre', 'Ceinture'].includes(card.series);
const objects = ['Prop', 'Pay Per View', 'Type de match', 'Ceinture', 'Titre'];
/** A card of a wrestler, a diva or a team: not an object, a place or a match. */
const isWrestler = (card      ) => !objects.includes(card.series);

/** Boosters count for the secrets in progress, then can reveal another one. */
export function countForSecrets(player        , packs          , now        ) {
  for (const [id, state] of Object.entries(player.road?.secrets ?? {})) {
    const secret = byId.get(id);
    if (!secret || secretWon(player, secret)) continue;
    secretMission(player, secret)?.forEach((part, index) => {
      const found = part.pack
        ? Math.max(state.have[index], ...packs.map(pack => pack.filter(part.match).length))
        : state.have[index] + packs.flat().filter(part.match).length;
      state.have[index] = Math.min(part.need, found);
    });
  }
  if (parisHour.format(now) === '00') find(player, 'casket');
  if (packs.some(pack => pack.some(card => card.series === 'Champion') && pack.some(isBelt))) find(player, 'champions');
  if (packs.some(pack => pack.some(card => card.number === '30'))) find(player, 'thirty');
  const series = (pack        , name        ) => pack.some(card => card.series === name);
  if (packs.some(pack => pack.some(card => card.edition === '2009-evolution' && card.subject.includes('Money in the Bank')))) find(player, '2009-briefcase');
  if (packs.some(pack => pack.some(card => ['Table', 'Ladder', 'Steel Chair'].includes(card.subject)))) find(player, '2009-tlc');
  if (packs.some(pack => ['Raw', 'SmackDown', 'ECW'].every(name => series(pack, name)))) find(player, '2009-draft');
  if (packs.some(pack => pack.some(card => card.subject.includes('Edge')) && series(pack, 'Diva'))) find(player, '2009-wedding');
  if (packs.length >= 5) find(player, '2009-scramble');
  // Paris time: the night runs from 22h to 6h and belongs to the evening's date.
  const [day, hour, weekday, minute] = parisClock(now);
  if (hour >= 22 || hour < 6) {
    const night = hour >= 22 ? day : parisClock(now - 86_400_000)[0];
    const road = roadOf(player);
    road.night = road.night?.date === night ? { date: night, count: road.night.count + packs.length } : { date: night, count: packs.length };
    if (road.night.count >= 5) find(player, '2010-extreme');
  }
  if (day.endsWith('-17')) find(player, '2010-sheamus');
  if (weekday === 'Sun' && hour >= 20) find(player, '2010-chamber');
  if (packs.some(pack => pack.some(card => level(card) >= 3))) find(player, '2011-miz');
  if (packs.some(pack => pack.some(card => card.subject === 'The Rock'))) find(player, '2011-rock');
  if ((hour === 3 || hour === 15) && minute === 16) find(player, '2011-austin');
  // The same card in two boosters in a row, the last one of the previous opening counting too.
  const road = roadOf(player);
  let previous = road.lastPack ?? [];
  for (const pack of packs) {
    if (pack.some(card => previous.includes(card.id))) find(player, '2011-usos');
    previous = pack.map(card => card.id);
  }
  if (packs.length) road.lastPack = previous;
  laterOpen(player, packs, now);
  // Every point of energy spent, the bonus too: rest in peace.
  if (packs.length && player.energy + (road.bonus ?? 0) <= 0) find(player, '2011-brothers');
}

const parisParts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short', timeZone: 'Europe/Paris' });
/** The date (YYYY-MM-DD), the hour, the day of the week and the minute in Paris. */
function parisClock(now        )                                   {
  const part = Object.fromEntries(parisParts.formatToParts(now).map(({ type, value }) => [type, value]));
  return [`${part.year}-${part.month}-${part.day}`, Number(part.hour), part.weekday, Number(part.minute)];
}

/** The general managers of 2009 and 2010: one of them as a name reveals the secret. */
const managers = ['theodore long', 'teddy long', 'vickie guerrero', 'tiffany'];
export function afterRename(player        , name        ) {
  if (managers.includes(name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim())) find(player, '2010-gm');
  fire(player, 'rename', { name: foldWords(name) });
}
/** A reward of the daily quests: opening and recycling both taken the same day. */
export function afterQuest(player        ) {
  if (!['open', 'recycle'].every(id => player.daily.claimed.includes(id))) return;
  find(player, '2011-nexus');
  bump(player, 'quests');
  fire(player, 'quest');
}
/** Energy bought with coins. */
export function afterRecharge(player        ) {
  find(player, '2011-million');
  if (waiting(player)) dayOf(player).recharges++;
  fire(player, 'recharge');
}
/** The chest of the day, taken three days in a row. */
export function afterChest(player        , streak         , now = Date.now()) {
  if (streak) find(player, '2010-trump');
  bump(player, 'chest');
  fire(player, 'chest', { now });
}

/** A recycled card: John Cena reveals the injured champion, and an ECW card sends the ECW quest back to zero. */
export function afterRecycle(player        , card      ) {
  if (card.subject.includes('John Cena')) find(player, 'injured');
  if (card.subject.includes('Shawn Michaels')) find(player, '2009-ladder');
  if ((player.daily.counts.recycle ?? 0) >= 3) find(player, '2010-ses');
  if (waiting(player)) dayOf(player).recycles++;
  fire(player, 'recycle', { card });
  const ecw = player.road?.secrets?.ecw;
  if (card.series === 'ECW' && ecw && !secretWon(player, byId.get('ecw') )) ecw.have = ecw.have.map(() => 0);
}

/** Hornswoggle's clover hides on one page of the site, a different one each day. */
export const cloverPages = ['home', 'collection', 'objectifs', 'jeux', 'tour', 'marche', 'echanges', 'joueur'];
export const cloverPage = (date        ) => cloverPages[[...date].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 1_000_003, 7) % cloverPages.length];

export const titlesOf = (player        ) => [
  ...secrets.filter(secret => secretWon(player, secret)).map(secret => secretTitle(player, secret)).filter(title => title !== undefined),
  ...formerSecrets.filter(secret => secretWon(player, secret)).map(secret => secret.title),
  // The belt of the former road, won against John Cena.
  ...(hasBadge(player, cena) ? ['Champion de WrestleMania'] : []),
  ...routes.filter(route => hasBadge(player, route.master)).map(beltTitle),
];

export const secretCommands = ['secret-find', 'secret-choose', 'secret-claim', 'title'];

export function actSecret(player        , command                                                                   , book      )           {
  const state = roadOf(player);
  if (command.type === 'title') {
    if (command.id === '') { delete state.title; return []; }
    const title = titlesOf(player).find(item => item === command.id);
    if (!title) throw Error('Ce titre n’est pas encore à toi.');
    state.title = title;
    if (title === 'Nexus') find(player, '2011-armband');
    fire(player, 'title');
    return [];
  }
  const secret = byId.get(String(command.id));
  if (!secret) throw Error('Secret inconnu.');
  if (command.type === 'secret-find') {
    if (!isOpen(player, secret.id)) throw Error('Rien à trouver ici pour l’instant.');
    if (secret.unlock) {
      findLater(player, secret, command.answer);
      return state.secrets?.[secret.id] ? [secret.id] : [];
    }
    if (secret.id === 'ecw') {
      // A free game, sent with its seed: four groups in four moves.
      if (typeof command.answer !== 'string' || !command.answer.startsWith('free:') || !isPerfect(command.answer, command.moves, book)) throw Error('Il faut une partie de Connexions sans erreur.');
    } else if (secret.id === '2010-dx') {
      // Two green letters, hidden on two pages: the secret opens with both.
      if (command.answer !== 'D' && command.answer !== 'X') throw Error('Il faut trouver une lettre verte.');
      const letters = (state.letters ??= []);
      if (!letters.includes(command.answer)) letters.push(command.answer);
      if (letters.length < 2) return [];
    } else if (!['under-ring', 'excuse', '2009-santina', '2011-gm'].includes(secret.id)) throw Error('Ce secret se découvre autrement.');
    find(player, secret.id);
    return [secret.id];
  }
  const progress = state.secrets?.[secret.id];
  if (!progress || secretWon(player, secret)) throw Error('Ce secret n’est pas en cours.');
  if (command.type === 'secret-choose') {
    const choice = Number(command.answer);
    if (progress.choice !== undefined || !secret.choice?.[choice]) throw Error('Choix indisponible.');
    progress.choice = choice;
    progress.have = secret.choice[choice].mission.map(() => 0);
    return [];
  }
  if (!secretDone(player, secret)) throw Error('La mission de ce secret n’est pas terminée.');
  claimOf(player, secretClaim(secret));
  if (secret.reward.energy) addBonus(player, secret.reward.energy);
  if (secret.reward.coins) player.coins += secret.reward.coins;
  const title = secretTitle(player, secret);
  if (title) state.title ??= title;
  return [secret.id];
}

function isPerfect(seed        , moves         , book      ) {
  return Array.isArray(moves) && moves.length === 4 && judge('connexions', seed, moves, book).won;
}
/** The daily games: Connexions without a mistake reveals ECW, a good Memory the briefcase, Catchdle in four tries the giant's casket, three different games won in a day the Slammys, a perfect Quiz the Harts, Les Voisins the Breaking Point. `again`: this game was already won today, so it does not count twice in the wins of the day. */
export function afterArcade(player        , id        , moves         , won         , seed = '', again = false) {
  const count = Array.isArray(moves) ? moves.length : Infinity;
  if (id === 'connexions' && won && count === 4) find(player, 'ecw');
  if (id === 'memory' && won && count <= 24) find(player, 'briefcase');
  if (id === 'catchdle' && won && count <= 4) find(player, '2009-casket');
  if (id === 'quiz' && won && Array.isArray(moves) && ringQuiz(seed).every((question, index) => question.answer === moves[index])) find(player, '2010-hart');
  if (id === 'voisins' && won) find(player, '2010-breaking');
  // The five games of the day, all finished: the one just played has its claim already.
  if (openGames.every(game => Object.hasOwn(player.claims ?? {}, arcadeClaim(game, player.daily.date)))) find(player, '2011-team');
  laterArcade(player, id, count, won, again);
  if (!won || again) return;
  const road = roadOf(player);
  const { date } = player.daily;
  road.dayWins = road.dayWins?.date === date ? { date, count: road.dayWins.count + 1 } : { date, count: 1 };
  if (road.dayWins.count >= 3) find(player, '2009-slammy');
}

// --- The engine of the secrets from 2012 on ---

const later = (player        )        => (roadOf(player).later ??= {});
/** The counters only run while a sentence from 2012 on is out, still to be found. */
const waiting = (player        ) => laterSecrets.some(secret => secret.unlock && isOpen(player, secret.id));
const dayOf = (player        )      => {
  const state = later(player);
  const date = player.daily.date;
  if (state.day?.date !== date) state.day = { date, packs: 0, recharges: 0, recycles: 0, wins: 0, won: [], bands: [] };
  return state.day;
};
const previousDay = (date        ) => new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);
/** One more day in a row for this key: twice the same day counts once, a missed day starts again. */
function bump(player        , key        ) {
  if (!waiting(player)) return;
  const streaks = (later(player).streaks ??= {});
  const date = player.daily.date;
  const streak = streaks[key];
  if (streak?.last === date) return;
  streaks[key] = { last: date, count: streak?.last === previousDay(date) ? streak.count + 1 : 1 };
}
const streakOf = (player        , key        ) => {
  const streak = later(player).streaks?.[key];
  return streak && (streak.last === player.daily.date || streak.last === previousDay(player.daily.date)) ? streak.count : 0;
};
const arcadeCoins = (player        ) => Object.entries(player.claims ?? {})
  .filter(([id]) => id.startsWith('arcade:') && id.endsWith(':' + player.daily.date)).reduce((sum, [, coins]) => sum + Number(coins), 0);
const bandOf = (hour        ) => ['nuit', 'matin', 'après-midi', 'soir'][Math.floor(hour / 6)];

                                                                                                                                                                                
/** Reveals the open secrets from 2012 on that wait for this event and pass its test. */
function fire(player        , on              , event        = {}) {
  if (!waiting(player)) return;
  const now = event.now ?? Date.now();
  const [date, hour, weekday, minute] = parisClock(now);
  const day = dayOf(player);
  const state = later(player);
  for (const secret of laterSecrets) {
    const unlock = secret.unlock;
    if (!unlock || !isOpen(player, secret.id)) continue;
    const since = () => ((state.since ??= {})[secret.id] ??= { packs: 0, recycles: 0, subjects: [] });
    // The counters since the sentence came out move for every open secret.
    if (on === 'open') since().packs += event.packs?.length ?? 0;
    if (on === 'recycle' && event.card) { since().recycles++; since().subjects.push(event.card.subject); }
    const book = event.book;
    const mine = (test                         ) => book ? Object.keys(player.cards).filter(id => player.cards[id] > 0 && book.byId.has(id)).map(id => book.byId.get(id) ).filter(test) : [];
    const context          = {
      player, id: secret.id, now, clock: { hour, minute, weekday, date: date.slice(8) }, day: { ...day, coins: arcadeCoins(player) },
      packs: event.packs ?? [], card: event.card, name: event.name, game: event.game, won: Boolean(event.won), moves: event.moves ?? Infinity,
      coinsBefore: event.coinsBefore ?? player.coins, lastOpen: event.lastOpen, lastWin: state.lastWin,
      streak: key => streakOf(player, key), since, recycledSince: () => since().subjects,
      energy: () => player.energy + (player.road?.bonus ?? 0),
      has: name => mine(card => card.subject === name).length > 0,
      copies: name => Math.max(0, ...mine(card => card.subject === name).map(card => player.cards[card.id])),
      mine, distinct: test => mine(test).length, total: () => Object.values(player.cards).reduce((sum, count) => sum + Math.max(0, count), 0),
    };
    const passes = unlock.on === 'pull' && on === 'open'
      ? (event.packs ?? []).flat().some(card => roadOfYear(secret.year).editions.includes(card.edition) && unlock.card (card))
      : unlock.on === 'title' && on === 'title' ? player.road?.title === unlock.title
        : unlock.on === on && unlock.on !== 'find' && (!unlock.test || unlock.test(context));
    if (passes) find(player, secret.id);
  }
}

/** The day's counters move before the secrets are tested. */
function laterOpen(player        , packs          , now        , book       ) {
  if (!waiting(player)) return;
  const state = later(player);
  const day = dayOf(player);
  day.packs += packs.length;
  const band = bandOf(parisClock(now)[1]);
  if (!day.bands.includes(band)) day.bands.push(band);
  bump(player, 'open');
  const lastOpen = state.lastOpen;
  state.lastOpen = now;
  fire(player, 'open', { packs, now, lastOpen, book });
}
function laterArcade(player        , game        , moves        , won         , again         ) {
  if (!waiting(player)) return;
  const day = dayOf(player);
  if (won) {
    if (!again) day.wins++;
    if (!day.won.includes(game)) day.won.push(game);
    bump(player, 'win');
    if (game === 'quiz' || game === 'catchdle') bump(player, game);
    later(player).lastWin = Date.now();
  }
  fire(player, 'arcade', { game, moves, won });
}
/** A secret from 2012 found on the site: words typed in the search, or a hidden object clicked on every page it hides on. */
function findLater(player        , secret        , answer         ) {
  const unlock = secret.unlock;
  if (unlock?.on !== 'find' || typeof answer !== 'string') throw Error('Ce secret se découvre autrement.');
  if (unlock.words) {
    if (!unlock.words.includes(foldWords(answer))) throw Error('Ce n’est pas le bon mot.');
    find(player, secret.id);
    return;
  }
  if (!unlock.pages?.includes(answer)) throw Error('Il n’y a rien à trouver sur cette page.');
  const clicks = ((later(player).clicks ??= {})[secret.id] ??= []);
  if (!clicks.includes(answer)) clicks.push(answer);
  if (unlock.pages.every(page => clicks.includes(page))) find(player, secret.id);
}
/** Words as the search folds them: no accents or capitals, letters only. */
export const foldWords = (text        ) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
/** The reward of a collection goal. */
export function afterGoal(player        ) {
  fire(player, 'goal');
}
