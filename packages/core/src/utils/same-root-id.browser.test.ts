/// <reference types="mocha" />
/**
 * Résolution des `id` (`trigger-id`, `next-focus`) dans la même racine que le composant : dans le
 * shadow DOM d'une application, un composant trouve ses cibles du même shadow root, et pas celles
 * du document (#423).
 */
import { aTimeout, expect, fixture } from '@open-wc/testing';
import type { ArAlert } from '../components/alert/alert.js';
import type { ArCollapse } from '../components/collapse/collapse.js';
import '../components/alert/index.js';
import '../components/collapse/index.js';

async function shadowHost(html: string): Promise<ShadowRoot> {
    const host = await fixture<HTMLElement>('<div></div>');
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = html;
    await aTimeout(50);
    return root;
}

describe('résolution des id dans la même racine', () => {
    it('ar-collapse[trigger-id] trouve un déclencheur du même shadow root', async () => {
        const root = await shadowHost(
            '<button id="t">Ouvrir</button><ar-collapse trigger-id="t"><p>Contenu</p></ar-collapse>',
        );
        const collapse = root.querySelector<ArCollapse>('ar-collapse')!;
        root.getElementById('t')!.click();
        await aTimeout(50);
        expect(collapse.open).to.equal(true);
    });

    it('ar-collapse[trigger-id] ne trouve pas un déclencheur du document', async () => {
        const outside = document.createElement('button');
        outside.id = 'dehors';
        document.body.append(outside);
        try {
            const root = await shadowHost(
                '<ar-collapse trigger-id="dehors"><p>Contenu</p></ar-collapse>',
            );
            const collapse = root.querySelector<ArCollapse>('ar-collapse')!;
            outside.click();
            await aTimeout(50);
            expect(collapse.open).to.equal(false);
        } finally {
            outside.remove();
        }
    });

    it('ar-alert[next-focus] reporte le focus sur un élément du même shadow root', async () => {
        const root = await shadowHost(
            '<button id="retour">Retour</button><ar-alert next-focus="retour">Message</ar-alert>',
        );
        const alert = root.querySelector<ArAlert>('ar-alert')!;
        const close = alert.shadowRoot!.querySelector<HTMLButtonElement>('[part~="close-button"]')!;
        close.click();
        await aTimeout(600);
        expect(root.activeElement === root.getElementById('retour')).to.equal(true);
    });
});
