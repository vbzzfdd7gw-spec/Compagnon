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

## Commandes en jeu

| Action | Commande |
|---|---|
| Se déplacer | clic sur une case bleue (le chemin s'affiche au survol) |
| Attaquer | clic sur un ennemi (la guerrière s'approche si besoin) |
| Foncer / Se désengager / Second souffle | touches 2 / 3 / 4, ou la barre d'actions |
| Fin du tour | Espace |

Sur téléphone : touchez une case ou un ennemi pour voir l'aperçu (chemin, chance de toucher),
puis touchez à nouveau pour confirmer. Le jeu s'adapte à l'écran : en portrait, le plateau est pivoté
pour avoir des cases plus grandes ; tourner le téléphone ne fait pas perdre la partie.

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
| `src/rules/` | Règles pures, sans Phaser, testées : dés, caractéristiques, grille, attaque, combat, IA |
| `src/data/` | Créatures, rencontres et cartes en données |
| `src/scenes/` | Écrans Phaser |
| `src/ui/` | Composants d'interface (bouton, journal, infobulle, thème) |

## Avancement

- [x] **Étape 1 — Prototype** : grille 16 × 12, 1 guerrier contre 2 gobelins, déplacement, attaque au corps à corps, tour par tour, victoire ou défaite.
  - En plus : initiative, gobelin archer (ligne de vue, couvert), attaques d'opportunité, Foncer, Se désengager,
    Second souffle, style Duel, Fuite agile des gobelins, prise en tenaille, terrain difficile et obstacles bas.
  - Rendu : jetons illustrés (SVG), dalles et murs générés, torches, barre d'actions, jets de dés affichés, effets.
- [ ] Étape 2 — Équipe (4 classes, initiative, IA de base)
