import { level,           } from './catalog.js';

// First region, 2008 to 2010: the eight champions, their badge, missions and quiz.
                                                                                                
                                                                                                          
                
                             
/** Question, right answer, then the wrong ones. */
                                                                        
                        
                                                                          
                                           
               
                                                               
  

export const star = (name        , need = 1, note         )       => ({
  need, note, label: `carte${need > 1 ? 's' : ''} ${name}`, match: card => card.subject.includes(name),
});
export const rareStar = (name        )       => ({
  need: 1, label: `carte ${name} Rare ou mieux`, match: card => card.subject.includes(name) && level(card) >= 2,
});
export const rareOnes = (need        )       => ({ need, label: 'cartes Rares ou mieux', match: card => level(card) >= 2 });
export const kind = (label        , series                   , need        )       => ({ need, label, match: card => [series].flat().includes(card.series) });
// Other editions keep the names of their own checklist.
export const legendSeries = ['Legends', 'Légende', 'Hall of Famer'];
export const belts = (need        ) => kind('ceintures', ['Titre', 'Ceinture'], need);
export const teams = (need        ) => kind('cartes Tag Team', 'Tag Team', need);
/** The son, not his father "The Million Dollar Man". */
export const isTedJr = (card      ) => card.subject.includes('DiBiase') && !card.subject.includes('Million');
/** A finishing move: the card names it, or it shows the champion in a finisher series. */
const finisher = (move        , name        )       => ({
  need: 1, label: `carte ${move}`,
  match: card => Boolean(card.move?.startsWith(move)) || (card.series === 'Finisher' && card.subject === name),
});

export const champions             = [
  {
    id: 'orton', name: 'Randy Orton', nickname: 'La Vipère', badge: 'RKO', icon: 'worm', pass: 4,
    cards: [
      [star('Randy Orton', 3)],
      [star('Randy Orton', 2), star('Cody Rhodes', 1, 'son élève dans Legacy')],
      [star('Randy Orton', 2), { need: 1, label: 'carte Ted DiBiase Jr.', note: 'son élève dans Legacy', match: isTedJr }],
    ],
    champion: [
      [finisher('RKO', 'Randy Orton'), star('John Cena', 1, 'son rival')],
      [finisher('RKO', 'Randy Orton'), star('Triple H', 1, 'son ancien chef')],
      [finisher('RKO', 'Randy Orton'), star('Batista', 1, 'son partenaire dans Evolution')],
    ],
    questions: [
      ['Quelle est la prise de finition de Randy Orton ?', 'RKO', 'Stunner', 'Codebreaker', 'Spear'],
      ['Quel animal lui sert de surnom ?', 'La vipère', 'Le cobra', 'Le loup', 'Le scorpion'],
      ['Qui est son père, lui aussi catcheur ?', 'Bob Orton', 'Dusty Rhodes', 'Ted DiBiase', 'Harley Race'],
      ['Quel clan mène-t-il avec Cody Rhodes et Ted DiBiase ?', 'Legacy', 'The Nexus', 'The Shield', 'The Corre'],
      ['Dans quel clan se fait-il connaître aux côtés de Triple H et Ric Flair ?', 'Evolution', 'D-Generation X', 'La Familia', 'Four Horsemen'],
      ['Comment s’appelle son équipe avec Edge ?', 'Rated-RKO', 'Jeri-Show', 'Air Boom', 'Team Hell No'],
      ['En quelle année gagne-t-il son premier Royal Rumble ?', '2009', '2005', '2007', '2011'],
      ['À quel âge gagne-t-il son premier titre mondial ?', '24 ans', '19 ans', '28 ans', '31 ans'],
    ],
  },
  {
    id: 'edge', name: 'Edge', nickname: 'The Rated-R Superstar', badge: 'Spear', icon: 'zap', pass: 4,
    cards: [
      [star('Edge', 2)],
      [star('Edge'), star('Christian', 1, 'son partenaire de toujours')],
      [star('Edge'), star('Rey Mysterio', 1, 'champion par équipe avec lui')],
    ],
    champion: [
      [belts(5)],
      [belts(4), teams(4)],
      [teams(10)],
    ],
    questions: [
      ['Quelle est la prise de finition d’Edge ?', 'Spear', 'Pedigree', 'RKO', 'Chokeslam'],
      ['Avec qui forme-t-il son équipe la plus célèbre ?', 'Christian', 'Matt Hardy', 'Chris Jericho', 'Kane'],
      ['Quel match est-il le tout premier à gagner, en 2005 ?', 'Money in the Bank', 'Elimination Chamber', 'Hell in a Cell', 'Casket Match'],
      ['Contre qui encaisse-t-il sa mallette en janvier 2006 ?', 'John Cena', 'Batista', 'Triple H', 'Undertaker'],
      ['De quel pays vient-il ?', 'Canada', 'États-Unis', 'Angleterre', 'Australie'],
      ['Quel surnom porte-t-il ?', 'The Rated-R Superstar', 'The Game', 'The Animal', 'The Viper'],
      ['En quelle année gagne-t-il son premier Royal Rumble ?', '2010', '2004', '2006', '2008'],
      ['Comment s’appelle son clan avec Vickie Guerrero ?', 'La Familia', 'Legacy', 'Evolution', 'The Nexus'],
    ],
  },
  {
    id: 'big-show', name: 'Big Show', nickname: 'Le plus grand athlète du monde', badge: 'Chokeslam', icon: 'hand', pass: 4,
    cards: [
      [star('Big Show', 3)],
      [star('Big Show', 2), star('Mark Henry', 1, 'l’homme le plus fort du monde')],
      [star('Big Show', 2), star('Kane', 1, 'champion par équipe avec lui')],
    ],
    champion: [
      [star('Great Khali', 1, 'le choc des géants')],
      [star('Mark Henry', 2, 'le choc des poids lourds')],
      [star('Kane', 1, 'l’autre maître du Chokeslam')],
    ],
    questions: [
      ['Quelle prise d’une seule main rend Big Show célèbre ?', 'Chokeslam', 'Clothesline', 'Superkick', 'DDT'],
      ['Comment s’appelle son équipe avec Chris Jericho ?', 'Jeri-Show', 'Rated-RKO', 'Air Boom', 'ShoMiz'],
      ['Quel boxeur affronte-t-il à WrestleMania XXIV ?', 'Floyd Mayweather', 'Mike Tyson', 'Evander Holyfield', 'Tyson Fury'],
      ['Contre qui le ring s’effondre-t-il en 2003 ?', 'Brock Lesnar', 'The Great Khali', 'Kane', 'Undertaker'],
      ['Quel sumo affronte-t-il à WrestleMania 21 ?', 'Akebono', 'Yokozuna', 'Rikishi', 'Konishiki'],
      ['Quel était son nom à la WCW ?', 'The Giant', 'The Wall', 'The Monster', 'Big Daddy'],
      ['Quel titre gagne-t-il en 2006 contre Rob Van Dam ?', 'ECW Championship', 'Intercontinental Championship', 'United States Championship', 'World Tag Team Championship'],
      ['Quel coup devient ensuite sa prise de finition ?', 'K.O. Punch', 'Superman Punch', 'Brogue Kick', 'Superkick'],
    ],
  },
  {
    id: 'jericho', name: 'Chris Jericho', nickname: 'Y2J', badge: 'Codebreaker', icon: 'binary', pass: 4,
    cards: [
      [star('Chris Jericho', 3)],
      [star('Chris Jericho', 2), star('The Miz', 1, 'son partenaire par équipe')],
      [star('Chris Jericho', 2), star('Shawn Michaels', 1, 'son grand rival de 2008')],
    ],
    champion: [
      [star('Edge', 1, 'son partenaire par équipe'), star('Big Show', 1, 'l’autre moitié de Jeri-Show')],
      [star('Shawn Michaels', 1, 'son grand rival de 2008'), star('Big Show', 1, 'l’autre moitié de Jeri-Show')],
      [star('Rey Mysterio', 1, 'son rival masqué de 2009'), star('Edge', 1, 'son adversaire à WrestleMania XXVI')],
    ],
    questions: [
      ['Quelle prise à deux genoux Jericho porte-t-il ?', 'Codebreaker', 'GTS', 'Pedigree', 'Attitude Adjustment'],
      ['Comment s’appelle sa prise de soumission ?', 'Walls of Jericho', 'Sharpshooter', 'Ankle Lock', 'Crossface'],
      ['Quel surnom porte-t-il depuis 1999 ?', 'Y2J', 'HBK', 'HHH', 'RVD'],
      ['Qui interrompt-il lors de ses débuts à la WWE ?', 'The Rock', 'Steve Austin', 'Triple H', 'Mankind'],
      ['Dans quel groupe de rock chante-t-il ?', 'Fozzy', 'Motörhead', 'Drowning Pool', 'Saliva'],
      ['Quels deux catcheurs bat-il le même soir en 2001 ?', 'The Rock et Steve Austin', 'Edge et Christian', 'Triple H et Kane', 'Kurt Angle et Big Show'],
      ['Qui bat-il à WrestleMania XXVI ?', 'Edge', 'John Cena', 'Rey Mysterio', 'CM Punk'],
      ['Contre qui perd-il à WrestleMania XIX ?', 'Shawn Michaels', 'The Rock', 'Brock Lesnar', 'Undertaker'],
    ],
  },
  {
    id: 'mysterio', name: 'Rey Mysterio', nickname: 'Le plus grand des petits', badge: '619', icon: 'drama', pass: 4,
    cards: [
      [star('Rey Mysterio', 2)],
      [star('Rey Mysterio'), star('Evan Bourne', 1, 'un autre voltigeur')],
      [star('Rey Mysterio'), star('Chavo Guerrero', 1, 'son rival de 2006')],
    ],
    champion: [
      [rareStar('Rey Mysterio')],
      [star('Batista', 1, 'champion par équipe avec lui'), star('Edge', 1, 'champion par équipe avec lui')],
      [star('Eddie Guerrero', 1, 'son ami et son rival')],
    ],
    questions: [
      ['Comment s’appelle la prise de Rey Mysterio autour des cordes ?', '619', 'RKO', 'F-5', '450 Splash'],
      ['D’où vient le nom « 619 » ?', 'De l’indicatif téléphonique de San Diego', 'De sa date de naissance', 'De son poids', 'Du nombre de ses victoires'],
      ['En quelle année gagne-t-il le Royal Rumble ?', '2006', '2003', '2008', '2010'],
      ['Avec quel numéro entre-t-il dans le Rumble qu’il gagne ?', '2', '7', '15', '30'],
      ['Comment s’appelle son fils, devenu catcheur ?', 'Dominik', 'Santos', 'Angel', 'Humberto'],
      ['Contre qui se bat-il pour Dominik à SummerSlam 2005 ?', 'Eddie Guerrero', 'Chavo Guerrero', 'Kurt Angle', 'JBL'],
      ['Quel titre gagne-t-il à WrestleMania 22 ?', 'World Heavyweight Championship', 'WWE Championship', 'Intercontinental Championship', 'United States Championship'],
      ['Que porte-t-il toujours sur le ring de la WWE ?', 'Un masque', 'Une couronne', 'Un chapeau', 'Des gants de boxe'],
    ],
  },
  {
    id: 'triple-h', name: 'Triple H', nickname: 'The Game', badge: 'Pedigree', icon: 'hammer', pass: 4,
    cards: [
      [star('Triple H', 2)],
      [star('Triple H'), star('Batista', 1, 'Evolution'), star('Randy Orton', 1, 'Evolution')],
      [star('Triple H'), star('Shawn Michaels', 1, 'D-Generation X')],
    ],
    champion: [
      [rareStar('Triple H')],
      [star('Triple H', 3)],
      [star('Ric Flair', 1, 'Evolution'), star('Batista', 1, 'Evolution'), star('Randy Orton', 1, 'Evolution')],
    ],
    questions: [
      ['Quelle est la prise de finition de Triple H ?', 'Pedigree', 'Tombstone', 'Spear', 'Sweet Chin Music'],
      ['Quel surnom porte-t-il ?', 'The Game', 'The Champ', 'The Phenom', 'The Nature Boy'],
      ['Quel outil emporte-t-il souvent sur le ring ?', 'Une masse', 'Une batte de baseball', 'Une échelle', 'Une guitare'],
      ['Quel clan fonde-t-il avec Shawn Michaels ?', 'D-Generation X', 'nWo', 'Evolution', 'The Corporation'],
      ['Que signifie « HHH » ?', 'Hunter Hearst Helmsley', 'Hunter Hart Hogan', 'Henry Hall Houston', 'Harley Hunter Hayes'],
      ['Qui a-t-il épousé ?', 'Stephanie McMahon', 'Lita', 'Trish Stratus', 'Vickie Guerrero'],
      ['Quel groupe joue sa musique « The Game » ?', 'Motörhead', 'Metallica', 'AC/DC', 'Fozzy'],
      ['En quelle année gagne-t-il son premier Royal Rumble ?', '2002', '1998', '2005', '2008'],
    ],
  },
  {
    id: 'batista', name: 'Batista', nickname: 'The Animal', badge: 'Batista Bomb', icon: 'bomb', pass: 4,
    cards: [
      [star('Batista', 2)],
      [star('Batista'), star('Triple H', 1, 'le chef qu’il a trahi')],
      [star('Batista'), star('Rey Mysterio', 1, 'champion par équipe avec lui')],
    ],
    champion: [
      [rareStar('Batista')],
      [star('Batista', 3)],
      [star('John Cena', 2, 'son rival de 2010'), star('Triple H', 1, 'son adversaire à WrestleMania 21')],
    ],
    questions: [
      ['Quelle est la prise de finition de Batista ?', 'Batista Bomb', 'Attitude Adjustment', 'Chokeslam', 'Last Ride'],
      ['Quel surnom porte-t-il ?', 'The Animal', 'The Beast', 'The Viper', 'The Deadman'],
      ['De quel clan fait-il partie avec Triple H ?', 'Evolution', 'Legacy', 'D-Generation X', 'The Nexus'],
      ['En quelle année gagne-t-il son premier Royal Rumble ?', '2005', '2001', '2008', '2010'],
      ['Qui bat-il à WrestleMania 21 ?', 'Triple H', 'John Cena', 'Undertaker', 'JBL'],
      ['Qui met fin à son règne à WrestleMania 23 ?', 'Undertaker', 'Edge', 'Kane', 'Randy Orton'],
      ['Quel personnage joue-t-il dans Les Gardiens de la Galaxie ?', 'Drax', 'Thanos', 'Groot', 'Ronan'],
      ['Qui bat-il à SummerSlam 2008 ?', 'John Cena', 'Edge', 'CM Punk', 'Big Show'],
    ],
  },
  {
    id: 'undertaker', name: 'Undertaker', nickname: 'The Deadman', badge: 'Tombstone', icon: 'skull', pass: 5,
    cards: [
      [star('Undertaker', 5), star('Casket Match')],
      [star('Undertaker', 5), star('Hell in a Cell')],
      [star('Undertaker', 5), star('Kane', 1, 'son frère')],
    ],
    champion: [
      [finisher('Tombstone', 'Undertaker')],
      [rareStar('Undertaker')],
      [star('Shawn Michaels', 2, 'battu deux fois à WrestleMania'), star('Kane', 1, 'son frère')],
    ],
    questions: [
      ['Quelle est la prise de finition d’Undertaker ?', 'Tombstone Piledriver', 'Pedigree', 'Brogue Kick', 'Swanton Bomb'],
      ['Qui est son frère dans l’histoire ?', 'Kane', 'Big Show', 'Mankind', 'Viscera'],
      ['Quel manager l’accompagne avec une urne ?', 'Paul Bearer', 'Paul Heyman', 'Bobby Heenan', 'Jimmy Hart'],
      ['À quel événement débute-t-il en 1990 ?', 'Survivor Series', 'Royal Rumble', 'WrestleMania', 'SummerSlam'],
      ['Qui met fin à sa série à WrestleMania ?', 'Brock Lesnar', 'Roman Reigns', 'Triple H', 'Shawn Michaels'],
      ['Qui jette-t-il du haut de la cage en 1998 ?', 'Mankind', 'Shawn Michaels', 'Kane', 'Steve Austin'],
      ['Qui affronte-t-il dans le tout premier Hell in a Cell ?', 'Shawn Michaels', 'Mankind', 'Triple H', 'Bret Hart'],
      ['Qui bat-il à WrestleMania XXV ?', 'Shawn Michaels', 'Triple H', 'Edge', 'Batista'],
    ],
  },
];

/** The last fight of the region, at WrestleMania. */
export const cena           = {
  id: 'cena', name: 'John Cena', nickname: 'The Champ', badge: 'WWE Championship', icon: 'trophy', pass: 5,
  cards: [
    [star('John Cena', 3)],
    [star('John Cena', 2), star('Randy Orton', 2, 'son plus grand rival'), star('Edge', 1, 'celui qui lui a pris son titre')],
    [star('John Cena', 2), star('Batista', 1, 'son adversaire à WrestleMania XXVI')],
  ],
  champion: [
    [rareStar('John Cena')],
    [star('John Cena', 2), belts(10)],
    [star('John Cena', 1), star('Shawn Michaels', 1, 'battu à WrestleMania 23')],
  ],
  questions: [
    ['Quelle est la prise de finition de John Cena ?', 'Attitude Adjustment', 'RKO', 'Batista Bomb', 'Spear'],
    ['Comment s’appelle sa prise de soumission ?', 'STF', 'Ankle Lock', 'Figure Four', 'Walls of Jericho'],
    ['Quel geste fait-il devant son visage ?', 'You can’t see me', 'Suck it', 'Yes !', 'Too sweet'],
    ['Qui bat-il à WrestleMania 21 pour son premier titre WWE ?', 'JBL', 'Triple H', 'Edge', 'Batista'],
    ['Avec quel numéro gagne-t-il le Royal Rumble 2008 ?', '30', '1', '2', '15'],
    ['Qui lui prend son titre en janvier 2006, avec une mallette ?', 'Edge', 'CM Punk', 'Randy Orton', 'Rob Van Dam'],
    ['Quel clan de débutants l’attaque en juin 2010 ?', 'The Nexus', 'Legacy', 'The Shield', 'Evolution'],
    ['Qui bat-il à WrestleMania XXVI ?', 'Batista', 'Shawn Michaels', 'Edge', 'Sheamus'],
  ],
};
