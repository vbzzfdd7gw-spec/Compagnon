# Les Lames de la Marche

Mini-RPG tactique au tour par tour (règles 5e simplifiées, SRD 5.1).
Le design complet est dans [`GAME_DESIGN.md`](GAME_DESIGN.md), les consignes de développement dans [`CLAUDE.md`](CLAUDE.md).

**Version en ligne :** https://vbzzfdd7gw-spec.github.io/Compagnon/lames/

## Lancer le jeu

```bash
cd lames-src
npm install      # la première fois
npm run dev      # puis ouvrir http://localhost:5173
```

## Le jeu

Une campagne pour une compagnie de **4 héros** (guerrière, clerc, roublard, magicien) à travers la Marche :
une carte de 14 étages (combats, élites, campements, trésors, marchand, événements) jusqu'au boss, Grohm le Broyeur.

- **Actions D&D 5e par classe** : Second souffle, Fougue, manœuvres ; Ruse (action bonus), Attaque sournoise ;
  sorts mineurs et emplacements (Projectile magique, Sommeil, Bouclier, Boule de feu…) ; Mot de guérison,
  Arme spirituelle, Esprits gardiens, Renvoi des morts-vivants… Concentration, jets de sauvegarde, états,
  attaques d'opportunité, jets contre la mort, réactions.
- **Progression** : XP, niveaux 1 à 5 (Attaque supplémentaire, sous-classes au niveau 3), un point de talent par niveau
  dans un arbre de 3 × 3 talents par classe, nouveaux sorts pour le magicien.
- **Butin** : armes +1/+2, armes enflammées, armures, boucliers, capes, anneaux, potions ; équipement depuis l'écran Équipe.
- **Repos** : repos court automatique après chaque combat, repos long au campement. Sauvegarde automatique.

## Commandes en jeu

| Action | Commande |
|---|---|
| Se déplacer | clic sur une case bleue (le chemin s'affiche au survol) |
| Attaquer | clic sur un ennemi (le héros s'approche si besoin) |
| Sort ou capacité | bouton de la barre d'actions, puis la cible |
| Annuler | clic droit ou Échap |
| Fin du tour / Tour auto | boutons en bas |

Sur téléphone : touchez une case ou un ennemi pour voir l'aperçu (chemin, chance de toucher),
puis touchez à nouveau pour confirmer. L'interface est en HTML et s'adapte au portrait comme au paysage.

Ajouter `?graine=42` à l'adresse rejoue toujours la même partie (dés identiques).

## Tester

```bash
npm test         # tests unitaires des règles (Vitest)
npm run build    # vérifie les types et compile le jeu dans ../lames/ (publié sur GitHub Pages)
```

Après une modification, lancer `npm run build` et committer aussi le dossier `../lames/` :
c'est lui que GitHub Pages publie.

## Organisation

| Dossier | Contenu |
|---|---|
| `src/rules/` | Règles pures, sans Phaser, testées : dés, grille, combat, actions, personnages, campagne, IA |
| `src/data/` | Classes, actions et sorts, talents, dons, objets, monstres, rencontres, cartes, événements |
| `src/scenes/` | Plateau Phaser (combat) |
| `src/ui/` | Interface HTML/CSS : HUD de combat, fiches de personnage, infobulles |
| `src/app.ts` | Enchaînement des écrans (titre, carte, combat, butin, boutique…) |

## Avancement

- [x] **Étape 1 — Prototype** : grille 16 × 12, 1 guerrier contre 2 gobelins, déplacement, attaque au corps à corps, tour par tour, victoire ou défaite.
  - En plus : initiative, gobelin archer (ligne de vue, couvert), attaques d'opportunité, Foncer, Se désengager,
    Second souffle, style Duel, Fuite agile des gobelins, prise en tenaille, terrain difficile et obstacles bas.
  - Rendu : jetons illustrés (SVG), dalles et murs générés, torches, barre d'actions, jets de dés affichés, effets.
- [x] **Étape 2 — Équipe** : 4 classes jouables avec leurs actions, initiative, IA des monstres et « Tour auto » pour les héros.
- [x] **Campagne** : carte, butin, montée de niveau, arbres de talents, boutique, événements, repos.
