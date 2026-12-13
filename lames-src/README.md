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
- [ ] Étape 2 — Équipe (4 classes, initiative, IA de base)
