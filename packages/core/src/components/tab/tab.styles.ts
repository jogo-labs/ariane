import { css } from 'lit';

export default css`
    :host {
        display: inline-flex;
        cursor: pointer;
        white-space: nowrap;
        user-select: none;
    }

    [part~='tab'] {
        display: flex;
        align-items: center;
        /* a11y-fallback: sans thème, le fond de l'onglet reste transparent par défaut (couleur/fond posés par le thème via ::part()) — le padding est le seul mécanisme séparant visuellement des onglets adjacents ; sans lui les libellés se collent les uns aux autres */
        padding: var(--ar-tab-padding-y, 1rem) var(--ar-tab-padding-x, 1.5rem);
        border-radius: inherit;
        /* Compense la bordure du parent ar-tab-group (tokens déclarés sur ar-tab-group, cf. tab-group.ts) — repli 0px volontaire pour un ar-tab utilisé hors d'un ar-tab-group. */
        margin-block-start: calc(-1 * var(--ar-tab-group-border-top-width, 0px));
        margin-block-end: calc(-1 * var(--ar-tab-group-border-bottom-width, 0px));
    }

    :host([selected]:not([disabled])) {
        cursor: default;
    }

    [part~='tab--selected'] {
        /* a11y-fallback: indicateur d'onglet sélectionné indiscernable sans thème (WCAG 2.4.7) */
        box-shadow: var(--ar-tab-selected-shadow, inset 0 -2px 0 Highlight);
    }

    :host([disabled]) {
        cursor: not-allowed;
    }

    :host(:focus-visible) {
        outline: 2px solid var(--ar-tab-focus-ring-color, ButtonText);
        /* a11y-fallback: anneau de focus potentiellement rogné par le conteneur overflow-x: auto de ar-tab-group sans thème (WCAG 2.4.7) */
        outline-offset: var(--ar-tab-focus-ring-offset, -2px);
    }
`;
