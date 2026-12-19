import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type ArAlert } from './alert.js';
import { fixture, waitForUpdate, getPart, requirePart, requireShadow } from '../../test-utils.js';
import './index.js';

// LocalizeController résout la langue via document.documentElement.lang, avec
// navigator.language comme secours (happy-dom retourne 'en-US' par défaut).
// En production, le site de doc pose lang="fr" sur <html> ; on reproduit ça ici
// pour que les assertions FR par défaut restent valides sans lang explicite.
document.documentElement.lang = 'fr';

describe('ArAlert', () => {
    let el: ArAlert;

    afterEach(() => el?.remove());

    // ── Rendu ─────────────────────────────────────────────────────────────────

    describe('rendu', () => {
        beforeEach(async () => {
            el = await fixture('<ar-alert></ar-alert>');
        });

        it('monte un shadow DOM', () => {
            expect(el.shadowRoot).not.toBeNull();
        });

        it('contient un part="icon"', () => {
            expect(getPart(el, 'icon')).not.toBeNull();
        });

        it('contient un part="body"', () => {
            expect(getPart(el, 'body')).not.toBeNull();
        });
    });

    // ── Valeurs par défaut ────────────────────────────────────────────────────

    describe('valeurs par défaut', () => {
        beforeEach(async () => {
            el = await fixture('<ar-alert></ar-alert>');
        });

        it('variant est info par défaut (role="status", pas d\'annonce assertive)', () => {
            expect(el.variant).toBe('info');
            expect(el.getAttribute('role')).toBe('status');
        });

        it('nextFocus est undefined par défaut', () => {
            expect(el.nextFocus).toBeUndefined();
        });

        it('withoutNotification vaut false par défaut', () => {
            expect(el.withoutNotification).toBe(false);
        });

        it('le bouton close est absent sans next-focus', () => {
            expect(getPart(el, 'close-button')).toBeNull();
        });
    });

    // ── Propriété variant ─────────────────────────────────────────────────────

    describe('propriété variant', () => {
        it("reflète variant en attribut HTML depuis l'attribut initial", async () => {
            el = await fixture('<ar-alert variant="success"></ar-alert>');
            expect(el.getAttribute('variant')).toBe('success');
        });
    });

    // ── Accessibilité ARIA : attribut role posé par le composant ───────────────
    //
    // Les lecteurs d'écran s'appuient sur l'attribut `role` du DOM (un rôle posé par
    // ElementInternals n'est pas pris en compte, #334). Le composant écrit donc l'attribut, tant
    // qu'il n'a pas été posé par l'auteur : absent, ou égal à la dernière valeur écrite par le
    // composant.

    describe('attribut role', () => {
        it.each([
            ['error', 'alert'],
            ['warning', 'alert'],
            ['success', 'status'],
            ['info', 'status'],
            ['custom', 'status'],
        ])('variant="%s" donne role="%s"', async (variant, expected) => {
            el = await fixture(`<ar-alert variant="${variant}"></ar-alert>`);
            expect(el.getAttribute('role')).toBe(expected);
        });

        it("le role existe dès l'insertion, avant le premier rendu", () => {
            el = document.createElement('ar-alert') as ArAlert;
            el.setAttribute('variant', 'error');
            document.body.append(el);
            expect(el.getAttribute('role')).toBe('alert');
        });

        it('changer variant met à jour le role posé par le composant', async () => {
            el = await fixture('<ar-alert variant="info"></ar-alert>');
            expect(el.getAttribute('role')).toBe('status');
            el.setAttribute('variant', 'error');
            await waitForUpdate(el);
            expect(el.getAttribute('role')).toBe('alert');
        });

        it('without-notification retire le role posé par le composant, et le retirer le rétablit', async () => {
            el = await fixture('<ar-alert variant="error" without-notification></ar-alert>');
            expect(el.hasAttribute('role')).toBe(false);
            el.removeAttribute('without-notification');
            await waitForUpdate(el);
            expect(el.getAttribute('role')).toBe('alert');
            el.setAttribute('without-notification', '');
            await waitForUpdate(el);
            expect(el.hasAttribute('role')).toBe(false);
        });

        it("urgent n'existe plus : ni propriété, ni effet de l'attribut", async () => {
            el = await fixture('<ar-alert variant="info" urgent></ar-alert>');
            expect('urgent' in el).toBe(false);
            expect(el.getAttribute('role')).toBe('status');
        });
    });

    describe('role posé par l’auteur', () => {
        it('un role présent au chargement n’est jamais modifié, ni signalé par un avertissement', async () => {
            const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            try {
                el = await fixture('<ar-alert role="status" variant="error"></ar-alert>');
                expect(el.getAttribute('role')).toBe('status');
                el.setAttribute('variant', 'info');
                el.setAttribute('without-notification', '');
                await waitForUpdate(el);
                expect(el.getAttribute('role')).toBe('status');
                expect(spy).not.toHaveBeenCalled();
            } finally {
                spy.mockRestore();
            }
        });

        it('un role posé après la connexion (liaison de framework) l’emporte sur celui du composant', async () => {
            el = await fixture('<ar-alert variant="error"></ar-alert>');
            expect(el.getAttribute('role')).toBe('alert');
            el.setAttribute('role', 'status');
            el.setAttribute('variant', 'info');
            await waitForUpdate(el);
            el.setAttribute('variant', 'error');
            await waitForUpdate(el);
            expect(el.getAttribute('role')).toBe('status');
        });

        it('un role d’auteur retiré rend l’attribut au composant à la mise à jour suivante', async () => {
            el = await fixture('<ar-alert role="status" variant="error"></ar-alert>');
            el.removeAttribute('role');
            el.setAttribute('variant', 'warning');
            await waitForUpdate(el);
            expect(el.getAttribute('role')).toBe('alert');
        });

        it('un role non ARIA-live d’auteur (banner) est respecté', async () => {
            el = await fixture('<ar-alert role="banner" variant="error"></ar-alert>');
            expect(el.getAttribute('role')).toBe('banner');
        });
    });

    // ── Icône ─────────────────────────────────────────────────────────────────

    describe('icône', () => {
        it('contient un slot nommé "icon"', async () => {
            el = await fixture('<ar-alert></ar-alert>');
            expect(requireShadow(el).querySelector('slot[name="icon"]')).not.toBeNull();
        });

        it('rend un svg par défaut dans le slot icon', async () => {
            el = await fixture('<ar-alert></ar-alert>');
            expect(requireShadow(el).querySelector('slot[name="icon"] svg')).not.toBeNull();
        });

        it('le svg par défaut a aria-hidden="true"', async () => {
            el = await fixture('<ar-alert></ar-alert>');
            const svg = requireShadow(el).querySelector('slot[name="icon"] svg');
            expect(svg?.getAttribute('aria-hidden')).toBe('true');
        });

        it('le path svg change quand variant change', async () => {
            el = await fixture('<ar-alert variant="success"></ar-alert>');
            const pathSuccess = requireShadow(el)
                .querySelector('slot[name="icon"] svg path')
                ?.getAttribute('d');

            el.variant = 'warning';
            await waitForUpdate(el);
            const pathWarning = requireShadow(el)
                .querySelector('slot[name="icon"] svg path')
                ?.getAttribute('d');

            expect(pathSuccess).not.toBe(pathWarning);
        });

        it('un slot icon custom remplace le svg par défaut', async () => {
            el = await fixture(`
                <ar-alert>
                    <svg slot="icon" data-custom="true" aria-hidden="true"></svg>
                </ar-alert>
            `);
            const slotEl = requireShadow(el).querySelector('slot[name="icon"]') as HTMLSlotElement;
            const assigned = slotEl.assignedElements();
            expect(assigned).toHaveLength(1);
            expect((assigned[0] as HTMLElement).dataset.custom).toBe('true');
        });

        it("n'affiche pas d'icône par défaut pour un variant custom inconnu", async () => {
            el = await fixture('<ar-alert variant="promo"></ar-alert>');
            expect(requireShadow(el).querySelector('slot[name="icon"] svg')).toBeNull();
        });

        it('logue un avertissement pour un variant custom inconnu', async () => {
            const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            el = await fixture('<ar-alert variant="promo"></ar-alert>');
            expect(spy).toHaveBeenCalledWith(expect.stringContaining('promo'));
            spy.mockRestore();
        });

        it("n'avertit pas pour un variant connu", async () => {
            const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            el = await fixture('<ar-alert variant="success"></ar-alert>');
            expect(spy).not.toHaveBeenCalled();
            spy.mockRestore();
        });

        it('n\'avertit pas pour un variant custom si slot="icon" est fourni', async () => {
            const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            el = await fixture(`
                <ar-alert variant="promo">
                    <svg slot="icon" aria-hidden="true"></svg>
                </ar-alert>
            `);
            expect(spy).not.toHaveBeenCalled();
            spy.mockRestore();
        });
    });

    // ── Bouton close ──────────────────────────────────────────────────────────

    describe('bouton close', () => {
        it("n'est pas rendu sans l'attribut next-focus", async () => {
            el = await fixture('<ar-alert></ar-alert>');
            expect(getPart(el, 'close-button')).toBeNull();
        });

        it('est rendu quand next-focus est défini', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            expect(getPart(el, 'close-button')).not.toBeNull();
        });

        it("n'est pas rendu si next-focus est une chaîne vide", async () => {
            el = await fixture('<ar-alert next-focus=""></ar-alert>');
            expect(getPart(el, 'close-button')).toBeNull();
        });

        it("n'est pas rendu si next-focus ne contient que des espaces", async () => {
            el = await fixture('<ar-alert next-focus="   "></ar-alert>');
            expect(getPart(el, 'close-button')).toBeNull();
        });

        it('le bouton close a aria-label="Fermer l\'alerte"', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            expect(requirePart(el, 'close-button').getAttribute('aria-label')).toBe(
                "Fermer l'alerte",
            );
        });

        it('porte le part combiné "close-button action-button"', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            expect(requirePart(el, 'close-button').getAttribute('part')).toBe(
                'close-button action-button',
            );
        });

        it('reflète next-focus en attribut HTML', async () => {
            el = await fixture('<ar-alert></ar-alert>');
            el.nextFocus = 'mon-bouton';
            await waitForUpdate(el);
            expect(el.getAttribute('next-focus')).toBe('mon-bouton');
        });
    });

    // ── canBeHidden ───────────────────────────────────────────────────────────

    describe('canBeHidden', () => {
        it('est false sans next-focus', async () => {
            el = await fixture('<ar-alert></ar-alert>');
            expect(el.canBeHidden).toBe(false);
        });

        it('est true avec un next-focus valide', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            expect(el.canBeHidden).toBe(true);
        });

        it('est false si next-focus est vide', async () => {
            el = await fixture('<ar-alert next-focus=""></ar-alert>');
            expect(el.canBeHidden).toBe(false);
        });

        it('est false si next-focus ne contient que des espaces', async () => {
            el = await fixture('<ar-alert next-focus="   "></ar-alert>');
            expect(el.canBeHidden).toBe(false);
        });

        it('redevient false après retrait de next-focus (attribut supprimé, pas juste vidé)', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            expect(el.canBeHidden).toBe(true);
            el.removeAttribute('next-focus');
            await waitForUpdate(el);
            expect(el.nextFocus).toBeNull();
            expect(el.canBeHidden).toBe(false);
        });

        it('ne plante pas si on ferme après que next-focus a été retiré (nextFocus null)', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            el.removeAttribute('next-focus');
            await waitForUpdate(el);
            // canBeHidden est false donc le bouton close n'est pas rendu — pas d'appel possible à _hide()
            expect(getPart(el, 'close-button')).toBeNull();
        });
    });

    // ── Fermeture ─────────────────────────────────────────────────────────────

    describe('fermeture', () => {
        it('un clic sur close passe hiding à true', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            // Force une durée de transition non nulle (simule un thème chargé) : sans thème,
            // _shouldAnimate() renvoie false et _finishHide() s'exécute de façon synchrone,
            // ce qui repasserait hiding à false avant même l'assertion ci-dessous.
            el.style.transitionDuration = '0.3s';
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            // hiding est un @state() privé — on y accède via cast. Sa réflexion en :state(hiding)
            // CSS externe est couverte par alert.browser.test.ts (happy-dom n'implémente pas :state()).
            expect((el as unknown as { hiding: boolean }).hiding).toBe(true);
        });

        it('émet ar-alert-closed après transitionend quand hiding=true (thème avec transition réelle)', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            // Force une durée de transition non nulle (simule un thème chargé) pour exercer
            // le chemin asynchrone : sans ça, _shouldAnimate() renverrait false en happy-dom
            // (aucune feuille de style chargée) et la fermeture serait synchrone.
            el.style.transitionDuration = '0.3s';
            const handler = vi.fn();
            el.addEventListener('ar-alert-closed', handler);

            // Simule le clic → hiding=true
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);

            // La fermeture attend bien la transition : rien n'est émis avant transitionend.
            expect(handler).not.toHaveBeenCalled();

            // Simule la fin de la transition CSS (transitionend)
            el.dispatchEvent(new Event('transitionend'));

            expect(handler).toHaveBeenCalledOnce();
        });

        it('ignore un second transitionend dans la même tâche (thème anime opacity ET transform)', async () => {
            // Régression #129 : le thème déclenche la transition sur deux propriétés
            // simultanément (opacity + transform). Par spec, `transitionend` se déclenche
            // une fois PAR PROPRIÉTÉ transitionnée — donc deux fois de suite ici. Sans reset
            // de `hiding` dans `_finishHide`, le second appel repasserait la garde et
            // ré-émettrait ar-alert-closed / redonnerait le focus une seconde fois.
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            el.style.transitionDuration = '0.3s';
            const handler = vi.fn();
            el.addEventListener('ar-alert-closed', handler);

            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);

            // Simule les deux transitionend (opacity, puis transform) dans la même tâche.
            el.dispatchEvent(new Event('transitionend'));
            el.dispatchEvent(new Event('transitionend'));

            expect(handler).toHaveBeenCalledOnce();
        });

        it("ferme instantanément (sans transitionend) quand aucun thème n'est chargé (durée de transition à 0)", async () => {
            // Régression #129 : si ariane.css n'est pas chargé, la transition CSS externalisée
            // (opacity/transform) ne s'applique jamais et la durée calculée reste à 0 — sans
            // garde JS, transitionend ne se déclencherait jamais et l'alerte resterait bloquée.
            const target = document.createElement('button');
            target.id = 'btn-retour-sans-theme';
            document.body.appendChild(target);

            el = await fixture('<ar-alert next-focus="btn-retour-sans-theme"></ar-alert>');
            const handler = vi.fn();
            el.addEventListener('ar-alert-closed', handler);

            // Aucun style inline, aucune feuille de thème chargée en environnement de test :
            // getComputedStyle(el).transitionDuration vaut '' (→ 0) en happy-dom par défaut.
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);

            // La fermeture doit être synchrone : pas de transitionend nécessaire.
            expect(handler).toHaveBeenCalledOnce();
            // L'alerte reste dans le DOM, masquée : c'est à l'application de la retirer.
            expect(el.isConnected).toBe(true);
            expect(el.hidden).toBe(true);
            expect(document.activeElement).toBe(target);

            target.remove();
        });

        it("n'émet pas ar-alert-closed si hiding=false au transitionend", async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            const handler = vi.fn();
            el.addEventListener('ar-alert-closed', handler);

            // Pas de clic → hiding reste false
            el.dispatchEvent(new Event('transitionend'));

            expect(handler).not.toHaveBeenCalled();
        });

        it('un transitionend qui bubble sans clic sur close (hiding=false) ne vole pas le focus', async () => {
            const target = document.createElement('button');
            target.id = 'btn-cible-survol';
            document.body.appendChild(target);

            el = await fixture('<ar-alert next-focus="btn-cible-survol"></ar-alert>');
            const initiallyFocused = document.activeElement;

            // Simule un transitionend qui bubble jusqu'à l'hôte SANS clic préalable sur le bouton
            // close (ex: transition CSS de survol/focus sur le bouton lui-même) — hiding reste false.
            el.dispatchEvent(new Event('transitionend'));

            expect(document.activeElement).toBe(initiallyFocused);
            expect(document.activeElement).not.toBe(target);

            target.remove();
        });

        it("ar-alert-close est annulable : annulé, l'alerte reste visible et ne se ferme pas", async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            const closed = vi.fn();
            el.addEventListener('ar-alert-close', (e) => {
                expect(e.cancelable).toBe(true);
                e.preventDefault();
            });
            el.addEventListener('ar-alert-closed', closed);
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            expect(closed).not.toHaveBeenCalled();
            expect(el.hidden).toBe(false);
            expect((el as unknown as { hiding: boolean }).hiding).toBe(false);
        });

        it('ar-alert-close est émis avant la fermeture, ar-alert-closed après', async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            const order: string[] = [];
            el.addEventListener('ar-alert-close', () => order.push(`close:${el.hidden}`));
            el.addEventListener('ar-alert-closed', () => order.push(`closed:${el.hidden}`));
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            expect(order).toEqual(['close:false', 'closed:true']);
        });

        it("si l'application retire l'alerte dans ar-alert-close, rien n'est émis après", async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            const closed = vi.fn();
            el.addEventListener('ar-alert-close', () => el.remove());
            el.addEventListener('ar-alert-closed', closed);
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            expect(closed).not.toHaveBeenCalled();
        });

        it("l'application peut réafficher l'alerte masquée (hidden = false)", async () => {
            el = await fixture('<ar-alert next-focus="btn-retour"></ar-alert>');
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            expect(el.hidden).toBe(true);
            el.hidden = false;
            expect(el.hasAttribute('hidden')).toBe(false);
        });

        it('logue un avertissement si next-focus pointe vers un ID inexistant', async () => {
            const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
            el = await fixture('<ar-alert next-focus="id-inexistant"></ar-alert>');

            // Sans thème chargé (durée de transition à 0 en happy-dom), la fermeture se termine
            // synchroniquement au clic — pas besoin de simuler transitionend.
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);

            expect(spy).toHaveBeenCalledOnce();
            expect(spy.mock.calls[0][0]).toContain('id-inexistant');
            spy.mockRestore();
        });

        it("reporte le focus sur l'élément cible à la fermeture", async () => {
            // Crée un bouton focusable avec l'ID attendu dans le document de test
            const target = document.createElement('button');
            target.id = 'btn-retour-focus';
            document.body.appendChild(target);

            el = await fixture('<ar-alert next-focus="btn-retour-focus"></ar-alert>');

            // Sans thème chargé (durée de transition à 0 en happy-dom), la fermeture se termine
            // synchroniquement au clic — pas besoin de simuler transitionend.
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);

            expect(document.activeElement).toBe(target);

            target.remove();
        });
    });

    describe('traduction', () => {
        it('lang="en" traduit aria-label du bouton close', async () => {
            document.body.innerHTML = '<div id="target"></div>';
            el = await fixture('<ar-alert next-focus="target" lang="en">Message</ar-alert>');
            expect(requirePart(el, 'close-button').getAttribute('aria-label')).toBe('Close alert');
        });
    });

    describe('detail des événements', () => {
        const closeAndCapture = async (html: string): Promise<CustomEvent> => {
            el = await fixture(html);
            const handler = vi.fn();
            el.addEventListener('ar-alert-closed', handler);
            (requirePart(el, 'close-button') as HTMLButtonElement).click();
            await waitForUpdate(el);
            expect(handler).toHaveBeenCalledOnce();
            return handler.mock.calls[0][0] as CustomEvent;
        };

        it("ar-alert-closed porte { id } avec l'id posé par le consommateur", async () => {
            const event = await closeAndCapture(
                '<ar-alert id="mon-alerte" next-focus="x"></ar-alert>',
            );
            expect(event.detail).toStrictEqual({ id: 'mon-alerte' });
        });

        it("ar-alert-closed porte { id: undefined } sans id (pas d'id généré)", async () => {
            const event = await closeAndCapture('<ar-alert next-focus="x"></ar-alert>');
            expect(event.detail).toStrictEqual({ id: undefined });
        });
    });
});
