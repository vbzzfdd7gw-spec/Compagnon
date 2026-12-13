# Consignes du projet — Les Lames de la Marche

Tu travailles sur un mini-RPG tactique au tour par tour. Le design complet est dans `GAME_DESIGN.md` : lis-le avant toute tâche.

## Technique
- TypeScript + Vite + Phaser 3. Jeu jouable dans le navigateur avec `npm run dev`.
- Code en anglais (noms de variables, fonctions), **tous les textes affichés en français**.
- Sépare strictement la logique de jeu (règles, dés, combat, progression) du rendu Phaser :
  - `src/rules/` : règles pures, sans Phaser, testables.
  - `src/data/` : classes, sorts, monstres, objets, arbres de talents en données (fichiers TS ou JSON).
  - `src/scenes/` : écrans Phaser.
  - `src/ui/` : composants d'interface.
- Les dés passent par une seule fonction avec un générateur aléatoire injectable (pour les tests).
- Tests unitaires avec Vitest pour tout `src/rules/`.

## Méthode de travail
- Avance étape par étape selon la feuille de route du `GAME_DESIGN.md`. Ne commence pas une étape avant que la précédente soit jouable.
- À la fin de chaque étape : lance les tests, vérifie que le jeu démarre, puis résume ce qui est jouable et comment le tester.
- Ajouter un sort, un monstre ou un nœud de talent doit se faire en ajoutant une donnée, sans toucher au moteur.
- Contenu de règles uniquement issu du SRD 5.1 (CC-BY-4.0) ou inventé. Pas de contenu protégé (noms, personnages ou sorts hors SRD).

## Terminologie française
PJ, PNJ, PV, CA, DD, jet de sauvegarde, jet d'attaque, avantage/désavantage, action bonus, réaction, emplacement de sort, sort mineur, concentration, repos court/long. Noms des sorts selon la traduction française officielle du SRD.
