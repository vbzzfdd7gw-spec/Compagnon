# Les Lames de la Marche — Document de game design

Mini-RPG tactique au tour par tour, inspiré de Baldur's Gate 3 et des règles D&D 5e (version simplifiée).
Jeu solo, jouable dans le navigateur, interface entièrement en français.

---

## 1. Vision

- **Le cœur du jeu** : des combats tactiques sur une grille, avec une petite équipe de 4 héros.
- **La boucle de jeu** : combat → butin et XP → montée de niveau (choix de sorts, dons, talents) → combat suivant, plus difficile.
- **Ce qu'on doit ressentir** : chaque montée de niveau est un vrai choix qui change la façon de jouer.
- **Durée d'une campagne** : 10 combats environ, niveaux 1 à 5.

## 2. Règles de base (5e simplifiée)

- **Dés** : d20 pour les attaques et les jets de sauvegarde, dés de dégâts classiques (d4 à d12).
- **Attaque** : d20 + modificateur + bonus de maîtrise ≥ CA de la cible. Un 20 naturel est un critique (dés de dégâts doublés), un 1 naturel est un échec automatique.
- **Avantage / désavantage** : lancer 2d20 et garder le meilleur ou le pire résultat.
  - Avantage : attaquer une cible à terre, attaquer en étant caché, attaquer de dos (prise en tenaille).
  - Désavantage : attaque à distance avec un ennemi au contact, cible à couvert partiel.
- **Caractéristiques** : FOR, DEX, CON, INT, SAG, CHA (modificateur = (valeur − 10) / 2, arrondi à l'inférieur).
- **Initiative** : d20 + mod. DEX au début du combat, ordre affiché en haut de l'écran.
- **Tour d'un personnage** :
  - Déplacement : 6 cases (9 m), qu'on peut fractionner.
  - 1 action (attaque, sort, Foncer, Se désengager, Aider, Se cacher).
  - 1 action bonus (si une capacité en donne une).
  - 1 réaction par round (attaque d'opportunité, certains sorts).
- **Attaque d'opportunité** : quitter la portée de mêlée d'un ennemi sans Se désengager.
- **PV à 0** : le héros est à terre et fait des jets de sauvegarde contre la mort (3 réussites = stabilisé, 3 échecs = mort). Un soin le relève.
- **Repos** : un repos court entre chaque combat (dés de vie), un repos long tous les 3 combats (tout est récupéré, emplacements de sorts compris).

## 3. L'équipe de départ

| Classe | Rôle | PV niv. 1 | CA | Capacités de départ |
|---|---|---|---|---|
| Guerrier | Tank, mêlée | 12 | 16 | Second souffle, choix d'un style de combat |
| Magicien | Dégâts de zone, contrôle | 7 | 12 | 3 sorts mineurs, 4 sorts de niv. 1 dans le grimoire |
| Clerc | Soin, soutien | 10 | 16 | Soins, *Bénédiction*, sort mineur *Flamme sacrée* |
| Roublard | Dégâts ciblés, mobilité | 9 | 14 | Attaque sournoise, Ruse (action bonus : Foncer / Se désengager / Se cacher) |

Chaque héros a un nom modifiable et un portrait simple (une icône colorée suffit au début).

## 4. Progression — le cœur du plaisir

### Expérience
- XP partagée par l'équipe à la fin de chaque combat.
- Paliers : niv. 2 = 300 XP, niv. 3 = 900, niv. 4 = 2 700, niv. 5 = 6 500.

### À chaque montée de niveau
Écran dédié, un héros après l'autre :
1. **PV** : dé de vie moyen + mod. CON (automatique, affiché).
2. **Choix de classe** : nouveau sort, nouvelle capacité ou nœud de l'arbre de talents.
3. **Niveau 3** : choix de la **sous-classe**, qui débloque une branche de l'arbre.
4. **Niveau 4** : choix entre **+2 à une caractéristique** et **un don**.
5. **Niveau 5** : capacité phare de classe (Attaque supplémentaire, sorts de niveau 3, etc.).

### Sous-classes (niveau 3)
| Classe | Option A | Option B |
|---|---|---|
| Guerrier | Champion (critiques sur 19-20, robustesse) | Maître de guerre (manœuvres avec dés de supériorité) |
| Magicien | Évocation (sorts de zone qui épargnent les alliés) | Abjuration (bouclier magique qui absorbe les dégâts) |
| Clerc | Domaine de la Vie (soins renforcés) | Domaine de la Guerre (attaques bonus, buffs offensifs) |
| Roublard | Voleur (action bonus d'objet, mobilité) | Assassin (avantage + critique sur les cibles qui n'ont pas encore joué) |

### Arbre de talents (ajout « jeu vidéo »)
En plus des règles 5e, chaque héros gagne **1 point de talent par niveau**.
- Un arbre par classe, environ 12 nœuds sur 3 rangées.
- Un nœud de rangée 2 demande 2 points investis en rangée 1, et ainsi de suite.
- Exemples : « +1 case de déplacement », « Second souffle soigne 2 PV de plus », « Les sorts de feu ignorent la résistance », « Attaque sournoise : +1d6 si la cible est isolée ».
- Affichage visuel : nœuds reliés par des lignes, verrouillés en gris, débloqués en couleur.

### Dons (niveau 4)
Une sélection d'environ 8 dons, par exemple : Robuste (+2 PV par niveau), Alerte (+5 initiative, ne peut pas être surpris), Maître des armes d'hast, Mage de guerre, Mobile, Sentinelle, Tireur d'élite, Chanceux.

## 5. Les sorts

Version 1 : environ 15 sorts au total, chacun avec portée, zone, jet de sauvegarde ou d'attaque, et effet.
- **Sorts mineurs** : *Trait de feu*, *Rayon de givre*, *Flamme sacrée*, *Main du mage* (facultatif).
- **Niveau 1** : *Projectile magique*, *Mains brûlantes*, *Bouclier*, *Sommeil*, *Soins*, *Bénédiction*, *Mot de guérison*, *Éclair traçant*.
- **Niveau 2** : *Toile d'araignée*, *Immobilisation de personne*, *Arme spirituelle*, *Rayon ardent*.
- **Niveau 3** : *Boule de feu*, *Esprits gardiens*.
- **Concentration** : un seul sort de concentration actif par lanceur, rompu si un jet de CON échoue après des dégâts.
- **Zones** : aperçu de la zone sur la grille avant de valider (cône, sphère, ligne).

N'utiliser que du contenu du **SRD 5.1** (licence CC-BY-4.0) pour les règles, sorts et monstres.

## 6. Combat sur grille

- Grille carrée (pas d'hexagones), environ 16 × 12 cases.
- Terrain : sol, murs (bloquent la vue), obstacles bas (couvert partiel), terrain difficile (coûte 2 cases), hauteur (avantage aux attaques à distance depuis une hauteur).
- **Lisibilité, comme dans BG3** :
  - Cases accessibles surlignées quand on sélectionne un personnage.
  - Survol d'un ennemi : chance de toucher en % et dégâts estimés.
  - Aperçu du chemin avec avertissement si une attaque d'opportunité va se déclencher.
  - Journal de combat en bas à droite (« Brunhilde attaque le Gobelin : 17 contre CA 15, touché ! 8 dégâts tranchants »).
- **IA ennemie** simple mais crédible : cibler le plus faible à portée, se mettre à couvert pour les archers, se regrouper autour du chef.

## 7. Ennemis (SRD)

Gobelin, Hobgobelin, Squelette, Zombie, Loup, Kobold, Orc, Bandit, Capitaine bandit, Ogre, Goule, Mage noir (homebrew simple), puis un boss final au niveau 5 (par exemple un Jeune dragon vert simplifié ou un Chef orc avec ses gardes).

## 8. Butin et équipement

- Emplacements : arme principale, arme secondaire ou bouclier, armure, 2 accessoires.
- Raretés : commun (blanc), peu commun (vert), rare (bleu), très rare (violet).
- Exemples : Épée longue +1, Arc de la vigie (avantage au 1er tir du combat), Anneau de protection (+1 CA et sauvegardes), Potion de soins (action bonus, 2d4+2).
- Inventaire partagé et écran d'équipement par héros.

## 9. Structure d'une campagne

- Carte de campagne avec des nœuds reliés (style Slay the Spire), où l'on choisit son chemin : combat, combat d'élite, repos, marchand, événement narratif.
- Campagne de 10 à 12 nœuds, boss final.
- Sauvegarde automatique dans le navigateur (localStorage).

## 10. Interface et ambiance

- Tout en français, avec la terminologie 5e francophone (PJ, PV, CA, DD, jet de sauvegarde, sorts en italique dans les infobulles).
- Ambiance dark fantasy médiévale : fond sombre, parchemin pour les menus, police à empattement pour les titres.
- Graphismes simples au début : formes et icônes colorées. On pourra ajouter des sprites plus tard.
- Écrans : Titre → Création/choix d'équipe → Carte de campagne → Combat → Butin → Montée de niveau → retour Carte.

## 11. Feuille de route

| Étape | Contenu | Résultat jouable |
|---|---|---|
| **1. Prototype** | Grille, 1 guerrier contre 2 gobelins, déplacement, attaque au corps à corps, tour par tour | On gagne ou on perd un combat |
| **2. Équipe** | 4 classes, initiative, journal de combat, IA de base | Combat 4 contre 5 complet |
| **3. Sorts** | 8 premiers sorts, emplacements, aperçu des zones | Le magicien et le clerc ont du sens |
| **4. Progression** | XP, écran de montée de niveau, niveaux 1 à 3, sous-classes | On sent le personnage grandir |
| **5. Arbres de talents** | Arbres des 4 classes, interface visuelle | Builds différents |
| **6. Campagne** | Carte à nœuds, repos, butin, équipement, sauvegarde | Une partie complète du début à la fin |
| **7. Finitions** | Niveaux 4-5, dons, boss, équilibrage, sons, animations | Jeu terminé |

Ne passer à l'étape suivante que lorsque l'étape en cours est jouable et testée.
