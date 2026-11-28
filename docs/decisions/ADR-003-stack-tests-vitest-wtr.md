# ADR-003 : Stack de tests dual — Vitest + @web/test-runner

**Statut :** Adopté
**Date :** 2026-02-10

## Contexte

Les composants Lit ont deux types de besoins de test distincts :

1. Tests unitaires rapides (logique, état, attributs) — pas besoin d'un vrai navigateur.
2. Tests d'accessibilité et de comportement Shadow DOM — nécessitent un vrai navigateur
   car happy-dom ne supporte pas correctement certains comportements Shadow DOM.

## Décision

Stack dual :

- **Vitest + happy-dom** pour les tests unitaires (`*.test.ts`). Rapide, pas de navigateur,
  couverture de code native.
- **@web/test-runner + Playwright (Chromium, Firefox, WebKit) + @open-wc/testing + axe-core** pour les tests
  browser (`*.browser.test.ts`, `*.a11y.test.ts`). Vrai navigateur, Shadow DOM réel,
  axe-core pour les audits d'accessibilité automatisés.

Les deux sont orchestrés depuis la racine via Turborepo (`test` et `test:browser`).

## Alternatives rejetées

- **Vitest browser mode** — en beta au moment du choix, API instable, support Shadow DOM
  limité pour les tests axe-core.
- **Jest + jsdom** — jsdom supporte encore moins bien le Shadow DOM que happy-dom.
  Moins adapté à l'écosystème ESM/Lit.
- **Migration complète vers WTR** — WTR ne produit pas de rapport de couverture de code
  natif, nécessiterait une consolidation manuelle. Objectif long terme possible.

## Conséquences

- Deux commandes séparées : `npm run test` (Vitest) et `npm run test:browser` (WTR).
- `npm run test:all` depuis la racine lance les deux.
- La CI exécute les tests browser en Chromium (celui du runner) et Firefox (`npx playwright install firefox`).
  WebKit n'y tourne pas : ses dépendances système ne sont pas dans l'image du runner et
  `playwright install --with-deps webkit` coûte plusieurs minutes d'`apt-get` par exécution. Il se lance
  en local, avant une PR qui touche le cœur (`npm run test:browser`, défaut Chromium + Firefox + WebKit).
- En local, installer les moteurs au premier setup : `npx playwright install chromium firefox webkit`.
  `ARIANE_BROWSERS=chromium,webkit` restreint la liste (par exemple si un moteur ne démarre pas sur la machine).

## Mise à jour (2026-11-28)

La décision d'origine ne nommait que Chromium ; le texte ci-dessus décrit l'état réel. La couverture
WebKit reste manuelle tant que la suite WebKit est instable sous charge (#418) : l'ajouter à la CI est
à reconsidérer une fois #418 traité (éventuellement en job non bloquant d'abord).
