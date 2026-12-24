import { describe, expect, it } from 'vitest';
import { LocalizeController } from '../controllers/localize.controller.js';
import { registerTranslation } from './register-translation.js';

// Fichier à part : le repli de la bibliothèque est un état de module, que `vi.resetModules()` ne
// réinitialise pas (dépendance externalisée) ; ici le module est chargé une seule fois, comme en usage.
describe('registerTranslation : repli anglais', () => {
    it('une surcharge de en vaut aussi pour une langue non fournie', () => {
        registerTranslation({ $code: 'en', $name: 'English', $dir: 'ltr', alertClose: 'Dismiss' });
        const term = (lang: string) =>
            (
                new LocalizeController({
                    addController() {},
                    lang,
                    dir: '',
                } as never) as unknown as {
                    term: (key: string) => string;
                }
            ).term('alertClose');

        expect(term('en')).toBe('Dismiss');
        expect(term('de')).toBe('Dismiss');
    });
});
