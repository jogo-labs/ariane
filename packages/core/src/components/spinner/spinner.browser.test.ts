/// <reference types="mocha" />
/**
 * Taille du spinner en vrai navigateur : pas d'attribut `size`, `::part(spinner)` suffit.
 */
import { expect, fixture } from '@open-wc/testing';
import type { ArSpinner } from './spinner.js';
import './index.js';

describe('ar-spinner — taille', () => {
    it('::part(spinner) fixe la largeur et la hauteur du SVG', async () => {
        const style = document.createElement('style');
        style.textContent = '.petit::part(spinner) { width: 1.5rem; height: 1.5rem; }';
        document.head.append(style);
        try {
            const el = await fixture<ArSpinner>('<ar-spinner class="petit"></ar-spinner>');
            const svg = el.shadowRoot!.querySelector('svg')!;
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
            expect(svg.getBoundingClientRect().width).to.equal(1.5 * rem);
            expect(svg.getBoundingClientRect().height).to.equal(1.5 * rem);
        } finally {
            style.remove();
        }
    });

    it('sans règle de page, le SVG garde sa taille structurelle (pas de spinner géant)', async () => {
        const el = await fixture<ArSpinner>('<ar-spinner></ar-spinner>');
        const svg = el.shadowRoot!.querySelector('svg')!;
        expect(svg.getBoundingClientRect().width).to.equal(56);
        expect(el.hasAttribute('size')).to.equal(false);
    });
});
