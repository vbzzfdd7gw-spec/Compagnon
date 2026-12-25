/* Familiers — données : types, capacités, 67 espèces, objets, dresseurs, histoire */
'use strict';
const TYPES = {
  normal: { nom: 'Commun', c: '#a39c8a' }, braise: { nom: 'Braise', c: '#ea6a35' }, onde: { nom: 'Onde', c: '#3f8fe0' }, seve: { nom: 'Sève', c: '#4fa845' }, pierre: { nom: 'Pierre', c: '#9a8468' },
  vent: { nom: 'Vent', c: '#4fb0bd' }, foudre: { nom: 'Foudre', c: '#d9a51c' }, givre: { nom: 'Givre', c: '#5ba9dc' }, ombre: { nom: 'Ombre', c: '#6a50a0' }, lumiere: { nom: 'Aube', c: '#e08aa0' },
};
const EFF = {
  normal: { pierre: .5 }, braise: { seve: 2, givre: 2, braise: .5, onde: .5, pierre: .5 }, onde: { braise: 2, pierre: 2, onde: .5, seve: .5 }, seve: { onde: 2, pierre: 2, seve: .5, braise: .5, vent: .5 },
  pierre: { vent: 2, foudre: 2, braise: 2, seve: .5, pierre: .5 }, vent: { seve: 2, ombre: 2, pierre: .5, foudre: .5 }, foudre: { onde: 2, vent: 2, foudre: .5, seve: .5, pierre: .5 },
  givre: { seve: 2, vent: 2, braise: .5, givre: .5, onde: .5 }, ombre: { lumiere: 2, normal: 2, ombre: .5 }, lumiere: { ombre: 2, givre: 2, lumiere: .5, braise: .5 },
};
const eff = (a, ts) => ts.reduce((k, d) => k * ((EFF[a] && EFF[a][d]) || 1), 1);

const MOVES = {};
const mv = (id, nom, type, pow, acc, o = {}) => { MOVES[id] = { nom, type, pow, acc, ...o }; };
mv('heurt', 'Heurt', 'normal', 40, 100); mv('ruee', 'Départ Vif', 'normal', 42, 100, { prio: 1 }); mv('fracas', 'Grand Fracas', 'normal', 80, 88, { tier: 2 });
[['braise', 'Tison', 'Pluie d’Escarbilles', 'Couronne de Feu', 'brule'], ['onde', 'Crachin', 'Lame de Fond', 'Grande Marée'], ['seve', 'Coup de Ronce', 'Valse des Feuilles', 'Racines Anciennes'], ['pierre', 'Caillasse', 'Colonne de Roc', 'Montagne Vive'],
  ['vent', 'Souffle Taquin', 'Faux du Vent', 'Œil du Cyclone'], ['foudre', 'Picotis', 'Arc Bleu', 'Colère du Ciel', 'engourdi'], ['givre', 'Grésil', 'Dague de Gel', 'Hiver Soudain', 'engourdi'], ['ombre', 'Murmure Noir', 'Griffe d’Encre', 'Nuit Totale'], ['lumiere', 'Lueur', 'Rayon d’Aube', 'Midi Éternel']]
  .forEach(([t, a, b, c, st]) => { mv(t + 1, a, t, 42, 100, { tier: 1, st: st && [st, .1] }); mv(t + 2, b, t, 66, 95, { tier: 2, st: st && [st, .18] }); mv(t + 3, c, t, 95, 88, { tier: 3, st: st && [st, .25] }); });
mv('normal1', 'Câlin Musclé', 'normal', 44, 100); mv('normal2', 'Cavalcade', 'normal', 66, 95, { tier: 2 }); mv('normal3', 'Charge du Troupeau', 'normal', 95, 88, { tier: 3 });
mv('cri', 'Cri Perçant', 'normal', 0, 100, { kind: 'debuff', stat: 'atk' }); mv('toile', 'Toile de Brume', 'normal', 0, 100, { kind: 'debuff', stat: 'def' }); mv('posture', 'Posture Ferme', 'normal', 0, 0, { kind: 'buff', stat: 'def' });
mv('elan', 'Élan du Cœur', 'normal', 0, 0, { kind: 'buff', stat: 'atk' }); mv('brise', 'Vent Arrière', 'vent', 0, 0, { kind: 'buff', stat: 'spd' }); mv('berceuse', 'Berceuse', 'normal', 0, 65, { kind: 'etat', st: ['sommeil', 1] }); mv('rosee', 'Rosée du Matin', 'seve', 0, 0, { kind: 'soin' });
const STATNOM = { atk: 'L’attaque', def: 'La défense', spd: 'La vitesse' };
const ETATS = { brule: { nom: 'Brûlure', court: 'BRÛ', c: '#e2602f', txt: 'est brûlé !' }, engourdi: { nom: 'Engourdi', court: 'ENG', c: '#c79a1c', txt: 'est engourdi !' }, sommeil: { nom: 'Sommeil', court: 'DOR', c: '#7a6ab0', txt: 's’endort…' } };

/* id: [nom, types, PV, Att, Déf, Vit, capture(0-255), évolution, statut(s) appris, habitat/description] */
const RAW = {
  braisoule: ['Braisoule', 'braise', 44, 52, 44, 60, 60, ['belembre', 14], 'cri', 'Sa laine garde la chaleur du premier feu de camp. Les nuits d’hiver, tout le troupeau dort contre lui.'],
  belembre: ['Bélembre', 'braise', 60, 70, 60, 76, 60, ['belicendre', 30], 'cri', 'Quand il gratte le sol du sabot, des étincelles jaillissent. Sa toison rougit avec la colère.'],
  belicendre: ['Bélicendre', 'braise,pierre', 82, 102, 92, 78, 45, 0, 'cri', 'Son corps de basalte s’est refroidi autour d’un cœur en fusion. Ses cornes sonnent comme une cloche.'],
  axolune: ['Axolune', 'onde', 48, 46, 50, 56, 60, ['mareaxe', 14], 'berceuse', 'Le croissant sur son front grandit et décroît avec la lune. Il ne dort que les nuits sans étoiles.'],
  mareaxe: ['Maréaxe', 'onde', 66, 62, 66, 70, 60, ['lunamaree', 30], 'berceuse', 'Il appelle la marée d’un battement de queue. Les pêcheurs le saluent toujours avant de sortir en mer.'],
  lunamaree: ['Lunamarée', 'onde,lumiere', 90, 88, 84, 86, 45, 0, 'berceuse', 'Il nage dans l’air comme dans l’eau, drapé d’un ruban de mer. Là où il passe, la nuit devient claire.'],
  glandours: ['Glandours', 'seve', 52, 50, 52, 42, 60, ['chenours', 14], 'rosee', 'Il refuse d’enlever son chapeau de gland, même pour dormir. Un gland perdu, c’est une forêt de plus.'],
  chenours: ['Chênours', 'seve', 72, 70, 70, 52, 60, ['sylvours', 30], 'rosee', 'Les rameaux de son casque bourgeonnent au printemps. Il défend les jeunes pousses contre tous.'],
  sylvours: ['Sylvours', 'seve,pierre', 104, 98, 96, 54, 45, 0, 'rosee', 'Un chêne entier pousse sur son dos. Des oiseaux y nichent, et il marche doucement pour ne pas les réveiller.'],
  bondelin: ['Bondelin', 'normal', 42, 46, 38, 64, 235, ['bondelan', 16], 'elan', 'Il enroule le bout de ses oreilles pour réfléchir. Plus la boucle est serrée, plus l’idée est bonne.'],
  bondelan: ['Bondélan', 'normal,seve', 68, 80, 60, 98, 110, 0, 'elan', 'Ses bois fleurissent à la course. On dit qu’il bat le vent d’une longueur d’oreille.'],
  brisette: ['Brisette', 'vent', 40, 46, 40, 66, 235, ['ventaile', 18], 'brise', 'Elle collectionne les courants d’air et les range par ordre de fraîcheur.'],
  ventaile: ['Ventaile', 'vent', 68, 84, 60, 102, 90, 0, 'brise', 'Ses plumes tranchent les nuages. Les marins lisent la météo dans ses cercles.'],
  mousseron: ['Mousseron', 'seve', 50, 46, 54, 30, 210, ['champiroi', 20], 'berceuse', 'Ses spores sentent le sous-bois après la pluie. Il éternue dès qu’on parle de sauce à la crème.'],
  champiroi: ['Champiroi', 'seve,lumiere', 86, 76, 88, 40, 80, 0, 'berceuse', 'Souverain autoproclamé du sous-bois. Il règne avec sagesse, sauf les jours de cueillette.'],
  epouvantin: ['Épouvantin', 'seve', 46, 50, 46, 48, 190, ['epouvantour', 22], 'toile', 'Il a peur des oiseaux. Les oiseaux, eux, l’adorent et lui volent un brin de paille en souvenir.'],
  epouvantour: ['Épouvantour', 'seve,ombre', 78, 94, 72, 66, 70, 0, 'toile', 'La citrouille lui sert de lanterne et de sourire. Il moissonne les cauchemars au clair de lune.'],
  theirisson: ['Théirisson', 'onde', 48, 40, 62, 40, 190, ['samovarisson', 22], 'posture', 'Il infuse à toute heure. Son parfum change selon l’humeur : menthe, bergamote ou bouderie.'],
  samovarisson: ['Samovarisson', 'onde,braise', 84, 78, 102, 44, 70, 0, 'posture', 'Le feu dans son ventre ne s’éteint jamais. S’asseoir près de lui guérit les gros chagrins.'],
  escabane: ['Escabane', 'normal', 52, 38, 68, 18, 200, ['escastel', 24], 'posture', 'Un locataire minuscule y vivrait. La lumière s’allume parfois, mais personne ne l’a jamais vu.'],
  escastel: ['Escastel', 'pierre', 88, 74, 122, 22, 70, 0, 'posture', 'Un royaume entier voyage sur son dos, à quatre mètres par jour. Le pont-levis se lève quand il a peur.'],
  parchemite: ['Parchemite', 'ombre', 44, 48, 46, 44, 190, ['grimoirex', 24], 'toile', 'Il ne mange que les bons livres. Les mauvais, il les corrige au crayon.'],
  grimoirex: ['Grimoirex', 'ombre', 72, 102, 74, 70, 60, 0, 'toile', 'Il réécrit sa dernière page chaque nuit. Ne lui demandez jamais comment finit l’histoire.'],
  meduson: ['Méduson', 'onde', 48, 46, 46, 54, 200, ['medusereine', 21], 'toile', 'Il flotte sur la brume des étangs et clignote pour dire bonjour.'],
  medusereine: ['Médusereine', 'onde,foudre', 84, 88, 74, 72, 70, 0, 'toile', 'Sa traîne danse sans musique. Une cour de Médusons éclaire toujours son passage.'],
  caillobu: ['Caillobu', 'pierre', 54, 54, 72, 24, 180, ['megalithor', 23], 'posture', 'Ses mains flottent parce qu’il a oublié qu’elles étaient en pierre. Personne n’ose le lui dire.'],
  megalithor: ['Mégalithor', 'pierre', 92, 96, 118, 32, 60, 0, 'posture', 'Les runes de son torse racontent la naissance des montagnes, dans une langue que lui seul fredonne.'],
  lucioline: ['Lucioline', 'foudre', 40, 50, 38, 70, 190, ['lanternelle', 21], 'brise', 'Elle s’allume quand on lui raconte une blague. Les meilleures font sauter les plombs.'],
  lanternelle: ['Lanternelle', 'foudre,vent', 70, 90, 62, 94, 70, 0, 'brise', 'Les ocelles de ses ailes guident les voyageurs égarés. Elle ne laisse personne seul dans le noir.'],
  erablin: ['Érablin', 'seve', 44, 54, 42, 62, 170, ['erabrenard', 25], 'elan', 'Sa queue change de couleur la première nuit d’automne. Il la montre à tout le monde pendant une semaine.'],
  erabrenard: ['Érabrenard', 'seve,braise', 74, 98, 66, 92, 55, 0, 'elan', 'Quatre queues pour quatre semaines d’octobre. La forêt attend son signal pour rougir.'],
  hiboulot: ['Hiboulot', 'vent', 48, 44, 50, 52, 180, ['horlohibou', 24], 'berceuse', 'Toujours à l’heure, sauf le matin. Son ventre fait tic-tac quand il est content.'],
  horlohibou: ['Horlohibou', 'vent,ombre', 82, 84, 78, 80, 60, 0, 'berceuse', 'À minuit pile, il arrête le temps pour finir sa sieste. Le monde ne s’en aperçoit jamais.'],
  chagrume: ['Chagrume', 'ombre', 42, 52, 40, 70, 180, ['chabysse', 24], 'toile', 'On croit caresser un chat, on caresse de la brume. Il ronronne quand même.'],
  chabysse: ['Chabysse', 'ombre', 70, 98, 62, 104, 55, 0, 'toile', 'Deux panaches de nuit le suivent. Les ombres s’écartent sur son passage, par politesse.'],
  crabourse: ['Crabourse', 'onde', 44, 54, 64, 38, 190, ['coffracrabe', 25], 'posture', 'Il économise depuis sa naissance. Il ne sait pas pourquoi, mais il a déjà trois écus.'],
  coffracrabe: ['Coffracrabe', 'onde,pierre', 76, 100, 112, 42, 55, 0, 'posture', 'Les pirates ont cherché son trésor. Il a gardé leurs chapeaux.'],
  cervolraie: ['Cervolraie', 'vent', 44, 46, 46, 66, 180, ['raietoile', 26], 'brise', 'Un enfant tient peut-être encore l’autre bout de la ficelle, quelque part.'],
  raietoile: ['Raiétoile', 'vent,onde', 82, 88, 72, 90, 55, 0, 'brise', 'La carte du ciel est dessinée sur son dos. Les navigateurs la suivent les yeux fermés.'],
  lampoisson: ['Lampoisson', 'onde', 46, 54, 48, 46, 180, ['abyssalampe', 26], 'cri', 'Il a peur du noir, alors il a apporté sa lampe.'],
  abyssalampe: ['Abyssalampe', 'onde,foudre', 90, 104, 80, 46, 50, 0, 'cri', 'Sa lanterne vient d’un navire perdu. Il cherche encore l’équipage pour la leur rendre.'],
  grenote: ['Grenote', 'onde', 46, 48, 44, 58, 190, ['crapaudion', 23], 'berceuse', 'Elle connaît une seule mélodie. Heureusement, elle est très jolie.'],
  crapaudion: ['Crapaudion', 'onde,normal', 92, 82, 82, 48, 65, 0, 'berceuse', 'Le bal du port commence quand il ouvre son accordéon et finit quand il s’endort dessus.'],
  marteaupe: ['Marteaupe', 'pierre', 52, 62, 56, 38, 180, ['forgetaupe', 26], 'elan', 'Elle tape d’abord, elle réfléchit ensuite, elle tape encore.'],
  forgetaupe: ['Forgetaupe', 'pierre,braise', 88, 112, 92, 42, 50, 0, 'elan', 'On vient de très loin pour lui faire réparer une épée, une cloche ou un cœur brisé.'],
  tatouille: ['Tatouille', 'braise', 48, 52, 66, 34, 180, ['tatoulave', 27], 'posture', 'Roulé en boule, il sent le pain chaud. Les voyageurs s’en servent de bouillotte.'],
  tatoulave: ['Tatoulave', 'braise,pierre', 86, 96, 116, 38, 50, 0, 'posture', 'Ses plaques sont des coulées refroidies. Il prend son bain dans les cratères.'],
  canarouage: ['Canarouage', 'foudre', 46, 50, 54, 52, 160, ['cygnengrenage', 28], 'elan', 'Il faut le remonter chaque matin. Il fait semblant de tomber en panne pour avoir un câlin.'],
  cygnengrenage: ['Cygnengrenage', 'foudre,vent', 78, 98, 88, 80, 45, 0, 'elan', 'Chef-d’œuvre d’un horloger inconnu. Son cœur tourne sans clé depuis trois cents ans.'],
  neigelou: ['Neigelou', 'givre', 46, 56, 44, 64, 170, ['borealoup', 28], 'cri', 'Il hurle à la lune, mais tout doucement, pour ne pas déclencher d’avalanche.'],
  borealoup: ['Boréaloup', 'givre,lumiere', 80, 102, 72, 98, 45, 0, 'cri', 'Sa crinière est un morceau d’aurore boréale tombé du ciel. La meute le suit à la lueur.'],
  yetichou: ['Yétichou', 'givre', 58, 56, 52, 36, 170, ['yetitan', 29], 'elan', 'Il tricote ses écharpes lui-même. Il en offre une à chaque ami, même s’il fait trente degrés.'],
  yetitan: ['Yétitan', 'givre', 110, 106, 86, 40, 45, 0, 'elan', 'Il porte les voyageurs perdus jusqu’à la vallée, puis repart avant d’être remercié.'],
  nuageline: ['Nuageline', 'vent', 56, 46, 48, 50, 150, ['nebuleine', 29], 'rosee', 'Elle pleut quand elle rit. Les jardiniers lui racontent des blagues tout l’été.'],
  nebuleine: ['Nébuleine', 'vent,foudre', 116, 94, 82, 52, 40, 0, 'rosee', 'Elle traverse les orages comme d’autres traversent la rue. Son chant s’entend trois vallées plus loin.'],
  astrionceau: ['Astrionceau', 'lumiere', 48, 56, 46, 60, 130, ['constellion', 31], 'cri', 'Chaque étoile de sa crinière est un vœu qu’il garde bien au chaud.'],
  constellion: ['Constellion', 'lumiere', 86, 108, 80, 92, 40, 0, 'cri', 'Quand il rugit, une constellation s’allume. Les astronomes ont cessé de chercher une autre explication.'],
  geodin: ['Géodin', 'pierre', 50, 50, 64, 34, 60, ['cristalezard', 24], 'posture', 'Une petite tête timide au fond d’une pierre banale. Il faut mériter de voir ses cristaux.'],
  cristalezard: ['Cristalézard', 'pierre,lumiere', 70, 76, 84, 58, 45, ['prismadrac', 36], 'posture', 'Ses cristaux tintent quand il court. La lumière du matin le rend chatouilleux.'],
  prismadrac: ['Prismadrac', 'pierre,lumiere', 100, 118, 104, 84, 30, 0, 'posture', 'Ses ailes changent un seul rayon de soleil en mille arcs-en-ciel. Il n’en existe qu’un par siècle.'],
  sapinel: ['Sapinel', 'seve,givre', 82, 76, 80, 48, 70, 0, 'rosee', 'Il descend au village une fois l’an, pour la fête. Il repart toujours avec une boule en plus.'],
  cerfaule: ['Cerfaule', 'seve,vent', 96, 100, 84, 94, 45, 0, 'rosee', 'Esprit de la forêt. Ses bois ne perdent jamais leurs feuilles, et la mousse fleurit sous ses pas.'],
  ilotortue: ['Îlotortue', 'onde,seve', 124, 90, 118, 34, 45, 0, 'rosee', 'Esprit de la mer. Plus d’un marin a accosté sur son dos et salué l’île avant qu’elle ne réponde.'],
  calderos: ['Caldéros', 'braise,pierre', 112, 120, 116, 28, 45, 0, 'posture', 'Esprit du volcan. Il porte la montagne sur ses épaules pour qu’elle n’écrase pas la vallée.'],
  mammaurore: ['Mammaurore', 'givre,pierre', 122, 108, 106, 44, 45, 0, 'posture', 'Esprit des neiges. Les cristaux de son dos ont gelé au tout premier matin du monde.'],
  corbatre: ['Corbâtre', 'ombre,vent', 92, 114, 82, 96, 30, 0, 'cri', 'Oiseau d’âtre et de cendre. Il ne naît que des feux qu’on a laissés mourir seuls.'],
  auberis: ['Aubéris', 'lumiere,vent', 118, 112, 100, 104, 90, 0, 'rosee', 'La première aube avait des ailes. Elle dort dans le Phare et rêve le jour qui vient.'],
};
const SPECIES = {}, DEX = Object.keys(RAW);
for (const id of DEX) {
  const [nom, ty, hp, atk, def, spd, capt, evo, stt, desc] = RAW[id], types = ty.split(','), a = types[0], b = types[1], tot = hp + atk + def + spd;
  const learn = [[1, 'heurt'], [1, a + 1], [4, stt], [8, b ? b + 1 : 'ruee'], [14, a + 2], [19, stt === 'elan' ? 'cri' : 'elan'], [23, b ? b + 2 : 'fracas'], [29, a + 3], [35, b ? b + 3 : 'fracas']].filter(([, m], i, L) => L.findIndex(q => q[1] === m) === i);
  SPECIES[id] = { nom, types, base: { hp, atk, def, spd }, tot, capt, evo: evo || null, learn, desc, size: tot > 360 ? 1.02 : tot > 270 ? .98 : 1 };
}
const ESPRITS = ['cerfaule', 'ilotortue', 'calderos', 'mammaurore'];

const ITEMS = {
  eclat: { nom: 'Éclat d’Aube', key: 1, desc: 'Un morceau de la toute première aube. Papy Lucien saurait quoi en faire.' },
  cristal: { nom: 'Cristal de Lien', prix: 150, ball: 1, desc: 'Propose ton amitié à un familier sauvage. Plus il est fatigué, plus il écoute.' },
  prisme: { nom: 'Prisme de Lien', prix: 420, ball: 1.8, flames: 2, desc: 'Un cristal bien plus lumineux. Presque irrésistible.' },
  tisane: { nom: 'Tisane', prix: 90, heal: 30, desc: 'Rend 30 PV à un familier.' }, infusion: { nom: 'Grande Infusion', prix: 260, heal: 90, flames: 2, desc: 'Rend 90 PV à un familier.' },
  baume: { nom: 'Baume Clair', prix: 110, cure: 1, desc: 'Soigne brûlure, engourdissement et sommeil.' }, plume: { nom: 'Plume d’Aube', prix: 500, revive: 1, flames: 1, desc: 'Relève un familier K.O. avec la moitié de ses PV.' },
};

/* Apparences : coiffure, couleurs, accessoire */
const L_ = (style, hair, skin, top, acc, legs = '#3d3a5c', x = '') => ({ style, hair, skin, top, acc, legs, x });
const LOOKS = {
  hero0: L_('meche', '#4a3258', '#f3c7a0', '#2f8f86', '#ffc94a'), hero1: L_('long', '#c96a3a', '#f6d2b2', '#6a58b8', '#ff8fa8'), hero2: L_('boucle', '#2c2230', '#a86e4a', '#d9693f', '#7ae0d0'),
  ambre: L_('chignon', '#d9a04a', '#e9b98e', '#f4efe2', '#e08a3a', '#6a5a7a', 'lunettes'), nola: L_('queue', '#e8e2f4', '#c98a62', '#c2405a', '#ffd76a'), maman: L_('long', '#4a3258', '#f3c7a0', '#e0a0b4', '#fff0d0'),
  papy: L_('chauve', '#f0ece6', '#e6b592', '#7a8a5a', '#c9a06a', '#5a4a3a', 'barbe'), fille: L_('couettes', '#f0b84a', '#f6d2b2', '#8a6ad0', '#ff9ac0'), gars: L_('meche', '#6a4a2a', '#e3ac82', '#5aa05a', '#f2d24a'), soin: L_('chignon', '#e07a9a', '#f6d2b2', '#eefaf4', '#4fbf9a'), marchand: L_('chapeau', '#6a4a3a', '#d9a27a', '#b8743a', '#f0d28a', '#4a3a3a', 'moustache'),
  rando: L_('chapeau', '#a85a2e', '#f0c09a', '#8a9a4a', '#e8d6a0'), pecheur: L_('bonnet', '#5a5a6a', '#d9a27a', '#3f7aa0', '#f0c84a', '#3d3a5c', 'barbe'), savant: L_('boucle', '#7a4a8a', '#f3c7a0', '#e8eef6', '#5a8ad0', '#4a4a6a', 'lunettes'), marin: L_('bonnet', '#3a3a4a', '#a86e4a', '#f0f4fa', '#3f6ac0'), mineur: L_('chapeau', '#3a2a2a', '#c98a62', '#a8623a', '#ffcf4a'), skieur: L_('bonnet', '#c9a05a', '#f6d2b2', '#4a8ad0', '#ff7a6a'),
  sylve: L_('long', '#3f8f56', '#e9c4a0', '#2f5f42', '#d9f08a', '#4a3a2a', 'couronne'), corail: L_('boucle', '#ff8a7a', '#a86e4a', '#1f7fa8', '#ffe2a0', '#2a4a6a', 'couronne'), braseor: L_('crete', '#ff7a2a', '#8a5236', '#5a2f34', '#ffb04a', '#2f2430', 'barbe'), boreas: L_('long', '#dff2ff', '#cfa58e', '#38559a', '#a8f0e8', '#2a3560', 'couronne'),
  cendreux: L_('capuche', '#5a5266', '#d9b49a', '#4a4354', '#e2603a', '#2a2432', 'masque'), scoria: L_('queue', '#e2502f', '#f0d0ba', '#3a3040', '#ff8a3a', '#2a2432'), morvane: L_('meche', '#b9b2c4', '#e2c4ae', '#2c2438', '#d9482f', '#1c1626', 'cape'),
};

/* ===== Dresseurs : [nom, apparence, équipe, écus, avant, défaite, ensuite, options] ===== */
const TR = {
  theo: ['Théo', 'gars', 'bondelin 4,brisette 4', 120, 'Hé ! On a tous les deux un familier, alors on est obligés de se battre. C’est la règle !', 'La règle dit que j’ai perdu, donc.', 'Les hautes herbes bougent ? C’est qu’un familier s’y promène. Approche-toi et tu verras bien.'],
  lise: ['Lise', 'rando', 'mousseron 5,theirisson 5', 160, 'Une pause thé ? Une pause duel ? Avec moi, c’est les deux en même temps.', 'Bien infusé, ce combat.', 'La Braise fait fuir la Sève, l’Onde éteint la Braise, et la Sève boit l’Onde. Retiens ce trio.'],
  marius: ['Marius', 'pecheur', 'meduson 6,grenote 6', 180, 'Chut ! Tu fais fuir les poissons. Bon, trop tard, battons-nous.', 'Ça ne mord pas aujourd’hui.', 'Maintiens B pour courir. Moi, je préfère rester assis.'],
  zoe: ['Zoé', 'fille', 'epouvantin 6,escabane 7', 200, 'Mon escargot a une maison. Et toi, tu vis où ?', 'Il est rentré chez lui…', 'Le Bois Murmure commence juste après. On y entend les arbres parler, surtout le soir.'],
  aubin: ['Aubin', 'rando', 'hiboulot 9,mousseron 9', 260, 'Je suis perdu depuis mardi. Un duel me changera les idées !', 'Toujours perdu. Et perdant.', 'Le Sanctuaire est au nord du carrefour. Moi ? J’attends mercredi.'],
  iris: ['Iris', 'savant', 'parchemite 9,lucioline 10', 280, 'J’étudie la peur du noir. Tu veux bien être mon cobaye ?', 'Résultat : la peur, c’était la mienne.', 'Les Cendreux rôdent à l’est. Ils éteignent tout ce qui brille.'],
  basile: ['Basile', 'gars', 'erablin 11,chagrume 10', 300, 'J’ai trouvé un Érablin ! Regarde ! REGARDE !', 'Il est beau quand même, hein ?', 'Il paraît que l’Esprit de la forêt se montre quand la Lanterne est rallumée.'],
  sb1: ['Disciple Fougère', 'fille', 'mousseron 10,bondelin 10', 260, 'La forêt teste d’abord ta patience. Ensuite, elle m’envoie moi.', 'La forêt te trouve patient.', 'Sylve écoute les familiers avant les humains.'],
  sb2: ['Disciple Lierre', 'rando', 'epouvantin 11,erablin 11', 280, 'Je m’accroche ! C’est mon métier !', 'J’ai lâché prise…', 'La Braise et le Vent sont tes meilleurs alliés ici.'],
  sylve: ['Sylve', 'sylve', 'epouvantin 11,mousseron 10,chenours 12', 1200, 'Je suis Sylve, Gardienne de la Lanterne Verte. Elle s’est éteinte la nuit où les Cendreux sont venus. Prouve-moi que ton lien peut la rallumer !', 'Écoute… la forêt respire de nouveau. C’est toi qu’elle attendait.', 'La mousse repousse déjà. Merci, Veilleur.', { flame: 1 }],
  c1: ['Cendreux', 'cendreux', 'chagrume 13,chagrume 13', 320, 'Une lanterne rallumée ? Le chef ne va pas aimer. Personne ne passe !', 'Trop… lumineux…', '', { gone: 1 }], c2: ['Cendreuse', 'cendreux', 'parchemite 14,hiboulot 13', 340, 'La nuit ne fait de mal à personne. Pourquoi tu t’acharnes ?', 'Peut-être que j’aimais bien le soleil, en fait.', '', { gone: 1 }],
  malo: ['Malo', 'marin', 'crabourse 15,cervolraie 15', 420, 'Hissez la voile ! Enfin, le familier. Tu m’as compris.', 'Homme à la mer !', 'Au bout de la jetée, certains soirs, on voit une île qui n’était pas là la veille.'],
  perle: ['Perle', 'fille', 'lampoisson 16,meduson 16', 440, 'Je cherche des coquillages. Tu ferais une jolie collection de défaites !', 'Oups. C’est moi la collection.', 'Coffracrabe garde les trésors qu’on oublie sur la plage.'],
  gaspard: ['Gaspard', 'pecheur', 'grenote 17,crabourse 17', 460, 'Trente ans que je pêche ici. Trente ans que je m’ennuie. En garde !', 'Voilà, ça, c’était une bonne journée.', 'Le bal du port reprendra quand la Lanterne Bleue brillera.'],
  sp1: ['Disciple Écume', 'marin', 'meduson 17,cervolraie 17', 420, 'La mer ne refuse personne. Moi, si !', 'Emporté par le courant…', 'Garde ton calme : Corail adore les vagues de panique.'],
  sp2: ['Disciple Nacre', 'savant', 'lampoisson 18,theirisson 18', 440, 'Marée haute dans trois, deux, un…', 'Marée basse.', 'La Foudre et la Sève font merveille contre l’Onde.'],
  corail: ['Corail', 'corail', 'grenote 18,cervolraie 18,mareaxe 20', 1900, 'Bienvenue sur ma vague ! Je suis Corail. La Lanterne Bleue guidait les bateaux ; depuis qu’elle dort, trois se sont perdus. Montre-moi une lumière à suivre !', 'Ha ! Tu m’as chavirée ! Regarde les bateaux, là-bas… ils rentrent.', 'Ce soir, on danse sur le port !', { flame: 2 }],
  oscar: ['Oscar', 'mineur', 'marteaupe 21,caillobu 21', 560, 'Tu entends ? Toc, toc. C’est la montagne qui frappe. Ou ma taupe.', 'C’était ma taupe.', 'Mégalithor fredonne la nuit. Ça fait trembler les tasses.'],
  flora: ['Flora', 'savant', 'tatouille 22,tatouille 22', 580, 'Température du sol : quatre-vingts degrés. Température du duel : bien plus !', 'Refroidissement complet.', 'L’Onde vient à bout de la lave. Presque toujours.'],
  c3: ['Cendreux', 'cendreux', 'chagrume 21,marteaupe 22', 520, 'Halte ! Dame Scoria inspecte la montagne.', 'Dame Scoriaaa !', '', { gone: 1 }],
  scoria: ['Scoria', 'scoria', 'tatouille 23,chagrume 23,erabrenard 25', 1500, 'Alors c’est toi, la petite étincelle ? Je suis Scoria, bras droit de Morvane. Il a tout perdu dans la lumière du Phare. Tu ne sais pas ce que tu rallumes !', 'Tsss. Va au Phare, si tu veux comprendre. Mais n’espère pas qu’il t’écoute.', '', { gone: 1, boss: 1 }],
  sm1: ['Disciple Silex', 'mineur', 'caillobu 23,tatouille 23', 560, 'Une étincelle, ça commence toujours par un choc !', 'Éteint net.', 'Braséor parle fort mais il a le cœur tendre.'], sm2: ['Disciple Tisonnier', 'gars', 'marteaupe 24,belembre 24', 580, 'Il fait chaud ? Attends la suite.', 'J’ai besoin d’eau.', 'L’Onde et la Pierre calmeront les flammes.'],
  braseor: ['Braséor', 'braseor', 'samovarisson 24,marteaupe 25,tatouille 25,belembre 26', 2600, 'BIENVENUE DANS MA FORGE ! Moi, c’est Braséor ! La Lanterne Rouge, je l’ai forgée de mes mains, et ces lâches l’ont soufflée ! Fais-moi voir ton feu !', 'Ça, c’est de l’acier ! Regarde-la flamber ! Non, je ne pleure pas, c’est la fumée.', 'Prends soin de ce feu, petit. Il est à toi aussi.', { flame: 3 }],
  elof: ['Elof', 'skieur', 'yetichou 27,neigelou 27', 700, 'Je suis tombé onze fois ce matin. Tu seras ma douzième !', 'Douze sur douze.', 'Le lac gelé est solide. Enfin, il l’était hier.'], maren: ['Maren', 'skieur', 'canarouage 28,nuageline 28', 720, 'Mon canard patine mieux que toi !', 'Coin…', 'Boréas attend au Sanctuaire, au nord. Couvre-toi.'],
  noe: ['Noé', 'gars', 'sapinel 29', 760, 'Il est venu à la fête et il n’est jamais reparti. Tu veux jouer avec nous ?', 'On remet les guirlandes et on recommence ?', 'Sapinel adore les chaussettes. Ne pose pas de question.'],
  sg1: ['Disciple Flocon', 'skieur', 'neigelou 29,yetichou 29', 720, 'Le silence de la neige… et maintenant, le bruit de ta défaite.', 'Le silence, donc.', 'Boréas ne sourit que deux fois par an.'], sg2: ['Disciple Verglas', 'fille', 'canarouage 30,hiboulot 30', 740, 'Attention, ça glisse !', 'Aïe.', 'La Braise fond le Givre. L’Aube aussi.'],
  boreas: ['Boréas', 'boreas', 'cygnengrenage 29,yetitan 30,nuageline 28,borealoup 31', 3400, 'Je suis Boréas. Morvane était mon ami, avant le Phare. Je garde la Lanterne Blanche pour le jour où il reviendra. Es-tu assez fort pour aller le chercher ?', 'Alors il reste de l’espoir. Va au Phare. Dis-lui… dis-lui que la porte est ouverte.', 'La nuit est longue, mais tu portes quatre flammes.', { flame: 4 }],
  c5: ['Cendreux', 'cendreux', 'epouvantour 31,chabysse 31', 900, 'Le Phare restera éteint. Le chef l’a promis à quelqu’un.', 'Il a promis…', '', { gone: 1 }], c6: ['Cendreuse', 'cendreux', 'grimoirex 32,horlohibou 31', 920, 'Tu ne peux pas comprendre sa peine.', 'Et si on s’était trompés ?', '', { gone: 1 }],
  scoria2: ['Scoria', 'scoria', 'tatoulave 32,chabysse 32,erabrenard 33', 1800, 'Encore toi. Je ne me bats plus pour lui. Je me bats pour qu’il n’ait plus mal. Laisse-nous la nuit !', 'Il est là-haut. S’il te plaît… ramène-le.', '', { gone: 1, boss: 1 }],
  morvane: ['Morvane', 'morvane', 'grimoirex 34,abyssalampe 34,epouvantour 34,corbatre 36', 5000, 'J’étais Veilleur. Mon compagnon s’est éteint ici, en gardant cette lumière. Depuis, chaque aube me rappelle qu’il n’est plus là. Alors j’ai choisi la nuit. Éteins-moi, si tu peux !', 'Cette chaleur… je l’avais oubliée. Il n’aurait pas voulu de cette nuit, n’est-ce pas ?', '', { gone: 1, boss: 1 }],
  nola1: ['Nola', 'nola', '@ 5', 150, 'Attends ! On a chacun un familier, le soleil brille et je déteste attendre. Duel !', 'D’accord, un point pour toi. J’en ai plein d’autres à marquer !', '', { gone: 1, rival: 1 }],
  nola2: ['Nola', 'nola', 'brisette 16,erablin 16,@ 17', 900, 'Te voilà enfin ! J’ai déjà mangé trois glaces en t’attendant. On voit qui a le plus progressé ?', 'Pfff. C’est les glaces. J’étais lourde.', '', { gone: 1, rival: 1 }],
  nola3: ['Nola', 'nola', 'ventaile 28,erabrenard 28,canarouage 27,@ 29', 1600, 'J’ai croisé Scoria. Elle pleurait. Je croyais que les méchants ne pleuraient pas… Aide-moi à penser à autre chose. Duel !', 'Merci. Va jusqu’au bout, d’accord ? Je surveille tes arrières.', '', { gone: 1, rival: 1 }],
  nola4: ['Nola', 'nola', 'ventaile 36,erabrenard 36,cygnengrenage 36,coffracrabe 36,constellion 36,@ 37', 8000, 'Les Lanternes brillent, le jour se lève, et il reste une question : qui est le meilleur Veilleur de Val-Lumière ? Pas de cadeau, cette fois !', 'Tu as gagné. Et tu sais quoi ? Je n’ai jamais été aussi contente de perdre.', 'On remet ça quand tu veux !', { rival: 1, boss: 1 }],
};
const TRAINERS = {}; for (const k in TR) { const [nom, look, team, reward, intro, lose, after, o = {}] = TR[k]; TRAINERS[k] = { id: k, nom, look, reward, intro, lose, after, ...o, team: team.split(',').map((q, i) => { const [sp, l] = q.split(' '); return [sp, o.lv ? o.lv[i] : +l]; }) }; }
