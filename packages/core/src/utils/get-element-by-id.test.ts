import { afterEach, describe, expect, it } from 'vitest';
import { getElementByIdInRoot } from './get-element-by-id.js';

describe('getElementByIdInRoot', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('trouve un élément du document depuis un hôte du document', () => {
        document.body.innerHTML = '<div id="host"></div><button id="cible"></button>';
        const host = document.getElementById('host')!;
        expect(getElementByIdInRoot(host, 'cible')?.id).toBe('cible');
    });

    it('ne cherche pas dans le document depuis un shadow root', () => {
        document.body.innerHTML = '<div id="host"></div><button id="cible"></button>';
        const shadow = document.getElementById('host')!.attachShadow({ mode: 'open' });
        const inner = document.createElement('span');
        shadow.append(inner);
        expect(getElementByIdInRoot(inner, 'cible')).toBeNull();
    });

    it('trouve un élément du même shadow root', () => {
        document.body.innerHTML = '<div id="host"></div>';
        const shadow = document.getElementById('host')!.attachShadow({ mode: 'open' });
        shadow.innerHTML = '<span id="a"></span><span id="b"></span>';
        expect(getElementByIdInRoot(shadow.getElementById('a')!, 'b')?.id).toBe('b');
    });

    it('renvoie null pour un hôte détaché', () => {
        const host = document.createElement('div');
        expect(getElementByIdInRoot(host, 'x')).toBeNull();
    });
});
