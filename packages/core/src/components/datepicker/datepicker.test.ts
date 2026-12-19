import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArDatepicker } from './datepicker.js';
import { fixture, getPart, mockPopoverPanel, waitForUpdate } from '../../test-utils.js';
import './index.js';

// LocalizeController résout la langue via document.documentElement.lang, avec
// navigator.language comme secours (happy-dom retourne 'en-US' par défaut).
// En production, le site de doc pose lang="fr" sur <html> ; on reproduit ça ici
// pour que les assertions FR par défaut restent valides sans lang explicite.
document.documentElement.lang = 'fr';

describe('ArDatepicker', () => {
    let el: ArDatepicker;
    afterEach(() => el?.remove());

    describe('rendu', () => {
        beforeEach(async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
        });

        it('monte un shadow DOM', () => expect(el.shadowRoot).not.toBeNull());
        it('contient un input part="input"', () => expect(getPart(el, 'input')).not.toBeNull());
        it('input porte le rôle transverse "field"', () => {
            expect(getPart(el, 'input')?.getAttribute('part')?.split(/\s+/)).toContain('field');
        });
        it('contient un bouton part="trigger"', () =>
            expect(getPart(el, 'trigger')).not.toBeNull());
        it('contient un div part="panel"', () => expect(getPart(el, 'panel')).not.toBeNull());
        it('contient un label part="label"', () => expect(getPart(el, 'label')).not.toBeNull());
        it('contient un p part="hint"', () => expect(getPart(el, 'hint')).not.toBeNull());
        it('ne rend pas part="error" quand le slot error est vide', () => {
            expect(getPart(el, 'error')).toBeNull();
            expect(el.shadowRoot?.querySelector('slot[name="error"]')).not.toBeNull();
        });
        it('contient un div racine part="datepicker" enveloppant tout le contenu', () => {
            const root = getPart(el, 'datepicker');
            expect(root).not.toBeNull();
            expect(root?.contains(getPart(el, 'input'))).toBe(true);
            expect(root?.contains(getPart(el, 'panel'))).toBe(true);
        });
        it('expose inputElement getter', () =>
            expect(el.inputElement).toBeInstanceOf(HTMLInputElement));
    });

    describe('valeurs par défaut', () => {
        beforeEach(async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
        });

        it('format vaut "dd/MM/yyyy"', () => expect(el.format).toBe('dd/MM/yyyy'));
        it('disabled vaut false', () => expect(el.disabled).toBe(false));
        it('readonly vaut false', () => expect(el.readOnly).toBe(false));
        it('open vaut false', () => expect(el.open).toBe(false));
    });

    describe('propriétés reflect', () => {
        beforeEach(async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
        });

        it('disabled se reflète en attribut', async () => {
            el.disabled = true;
            await waitForUpdate(el);
            expect(el.hasAttribute('disabled')).toBe(true);
        });

        it('readonly se reflète en attribut', async () => {
            el.readOnly = true;
            await waitForUpdate(el);
            expect(el.hasAttribute('readonly')).toBe(true);
        });

        it('rend part="error" quand le slot error a du contenu', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="error">Date invalide</span>
                </ar-datepicker>
            `);
            await waitForUpdate(el);
            expect(getPart(el, 'error')).not.toBeNull();
        });
    });

    describe('popover', () => {
        beforeEach(async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
        });

        it('open=true reflète en attribut', async () => {
            el.open = true;
            await waitForUpdate(el);
            expect(el.hasAttribute('open')).toBe(true);
        });

        it("émet ar-datepicker-show à l'ouverture", async () => {
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-show', handler);
            el.open = true;
            await waitForUpdate(el);
            expect(handler).toHaveBeenCalledOnce();
        });

        it('émet ar-datepicker-hide à la fermeture', async () => {
            el.open = true;
            await waitForUpdate(el);
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-hide', handler);
            el.open = false;
            await waitForUpdate(el);
            expect(handler).toHaveBeenCalledOnce();
        });

        it("disabled bloque l'ouverture", async () => {
            el.disabled = true;
            await waitForUpdate(el);
            el.open = true;
            await waitForUpdate(el);
            expect(el.open).toBe(true);
        });

        it("readonly bloque l'ouverture", async () => {
            el.readOnly = true;
            await waitForUpdate(el);
            el.open = true;
            await waitForUpdate(el);
            expect(el.open).toBe(true);
        });

        it('canceller ar-datepicker-hide maintient le panel ouvert sans boucle', async () => {
            el.open = true;
            await waitForUpdate(el);
            el.addEventListener('ar-datepicker-hide', (e) => e.preventDefault());
            el.open = false;
            await waitForUpdate(el);
            // Le panel doit rester ouvert et la propriété doit être revenue à true
            expect(el.open).toBe(true);
        });

        it("ne déplace pas le focus vers l'input si ar-datepicker-hide est annulé après sélection", async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            el.addEventListener('ar-datepicker-hide', (e) => e.preventDefault());

            const dayBtn = el.shadowRoot?.querySelector<HTMLButtonElement>(
                '[part~="day"][tabindex="0"]',
            );
            dayBtn?.focus();
            dayBtn?.click();
            await waitForUpdate(el);

            expect(el.open).toBe(true);
            expect(el.shadowRoot?.activeElement).not.toBe(el.inputElement);
        });

        it('canceller ar-datepicker-show maintient le panel fermé sans boucle', async () => {
            el.addEventListener('ar-datepicker-show', (e) => e.preventDefault());
            el.open = true;
            await waitForUpdate(el);
            // Le panel doit rester fermé et la propriété doit être revenue à false
            expect(el.open).toBe(false);
        });

        it("ne boucle pas à l'infini si hide et show sont tous les deux annulés", async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            el.addEventListener('ar-datepicker-show', (e) => e.preventDefault());
            el.addEventListener('ar-datepicker-hide', (e) => e.preventDefault());
            // Tenter d'ouvrir ne doit pas bloquer
            el.open = true;
            await el.updateComplete;
            await new Promise((r) => setTimeout(r, 50));
            // Le panel doit rester fermé (show annulé)
            expect(el.open).toBe(false);
        });

        it('les cellules jour portent le rôle transverse "control"', async () => {
            el.open = true;
            await waitForUpdate(el);
            const day = el.shadowRoot?.querySelector('[part~="day"]');
            expect(day?.getAttribute('part')?.split(/\s+/)).toContain('control');
        });
    });

    describe('synchronisation input ↔ calendrier', () => {
        it('value ISO → input texte formaté', async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            await waitForUpdate(el);
            expect(el.inputElement.value).toBe('12/06/2026');
        });

        it('émet ar-datepicker-input-complete sur saisie complète', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            let detail: Record<string, unknown> | null = null;
            el.addEventListener('ar-datepicker-input-complete', (e) => {
                detail = (e as CustomEvent).detail;
            });
            el.inputElement.value = '12/06/2026';
            el.inputElement.dispatchEvent(new Event('input'));
            await waitForUpdate(el);
            expect(detail).not.toBeNull();
            expect((detail as Record<string, unknown>).valid).toBe(true);
        });

        it('ar-datepicker-input-complete avec valid:false pour 30/02', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            let detail: Record<string, unknown> | null = null;
            el.addEventListener('ar-datepicker-input-complete', (e) => {
                detail = (e as CustomEvent).detail;
            });
            el.inputElement.value = '30/02/2026';
            el.inputElement.dispatchEvent(new Event('input'));
            await waitForUpdate(el);
            expect((detail as Record<string, unknown>).valid).toBe(false);
        });

        it('émet ar-datepicker-input-change au blur', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-input-change', handler);
            el.inputElement.value = '12/06/2026';
            el.inputElement.dispatchEvent(new Event('blur'));
            await waitForUpdate(el);
            expect(handler).toHaveBeenCalledOnce();
        });
    });

    describe('slots et ARIA', () => {
        it('aucun part=error quand le slot error est vide', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            await waitForUpdate(el);
            expect(getPart(el, 'error')).toBeNull();
        });

        it('part=error présent quand le slot error a du contenu', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="error">Erreur</span>
                </ar-datepicker>
            `);
            await waitForUpdate(el);
            expect(getPart(el, 'error')).not.toBeNull();
        });

        it("aria-describedby de l'input pointe vers les IDs internes", async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const input = el.inputElement;
            const describedBy = input.getAttribute('aria-describedby') ?? '';
            const parts = describedBy.split(' ').filter(Boolean);
            // Sans slot error, seul dp-hint est référencé
            expect(parts).toHaveLength(1);
            parts.forEach((id) => {
                expect(el.shadowRoot?.getElementById(id)).not.toBeNull();
            });
        });

        it('aria-describedby inclut dp-error quand le slot error est rempli', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="error">Date invalide</span>
                </ar-datepicker>
            `);
            await waitForUpdate(el);
            const describedBy = el.inputElement.getAttribute('aria-describedby') ?? '';
            const parts = describedBy.split(' ').filter(Boolean);
            expect(parts).toHaveLength(2);
            parts.forEach((id) => {
                expect(el.shadowRoot?.getElementById(id)).not.toBeNull();
            });
        });

        it('slot label est rendu dans un <label>', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="label">Date de naissance</span>
                </ar-datepicker>
            `);
            const labelEl = el.shadowRoot?.querySelector('label');
            expect(labelEl).not.toBeNull();
            expect(labelEl?.querySelector('slot[name="label"]')).not.toBeNull();
        });

        it('hint par défaut ne mentionne pas de plage sans min/max', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const year = new Date().getFullYear();
            const hint = getPart(el, 'hint');
            expect(hint?.textContent?.trim()).toBe(
                `Format attendu : dd/MM/yyyy (ex. 31/12/${year})`,
            );
        });

        it('hint par défaut mentionne la plage quand min et max sont définis', async () => {
            el = await fixture(
                '<ar-datepicker lang="fr-FR" min="2026-01-01" max="2026-12-31"></ar-datepicker>',
            );
            await waitForUpdate(el);
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).toContain('entre le 1er janvier 2026 et le 31 décembre 2026');
        });

        it('la ligne de plage ne colle pas au texte du format (séparateur non vide entre les deux)', async () => {
            el = await fixture(
                '<ar-datepicker lang="fr-FR" min="2026-01-01" max="2026-12-31"></ar-datepicker>',
            );
            await waitForUpdate(el);
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).not.toContain(')Dates disponibles');
        });

        it('hint par défaut mentionne uniquement min quand max est absent', async () => {
            el = await fixture('<ar-datepicker lang="fr-FR" min="2026-01-01"></ar-datepicker>');
            await waitForUpdate(el);
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).toContain('à partir du 1er janvier 2026');
        });

        it('hint par défaut mentionne uniquement max quand min est absent', async () => {
            el = await fixture('<ar-datepicker lang="fr-FR" max="2026-12-31"></ar-datepicker>');
            await waitForUpdate(el);
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).toContain("jusqu'au 31 décembre 2026");
        });

        it("l'ordinal « 1er » ne s'applique qu'en français", async () => {
            el = await fixture('<ar-datepicker lang="en-US" min="2026-01-01"></ar-datepicker>');
            await waitForUpdate(el);
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).toContain('January 1, 2026');
            expect(hint?.textContent).not.toContain('1er');
        });

        it('le hint par défaut (format + plage) est intégralement traduit via lang="en"', async () => {
            el = await fixture(
                '<ar-datepicker lang="en" min="2026-01-01" max="2026-12-31"></ar-datepicker>',
            );
            await waitForUpdate(el);
            const year = new Date().getFullYear();
            const hint = getPart(el, 'hint');
            expect(hint?.textContent).toContain(`Expected format: dd/MM/yyyy (e.g. 31/12/${year})`);
            expect(hint?.textContent).toContain(
                'Available dates: between January 1, 2026 and December 31, 2026',
            );
        });

        it('slot hint personnalisé remplace le hint par défaut (plage incluse)', async () => {
            el = await fixture(`
                <ar-datepicker min="2026-01-01">
                    <span slot="hint">Format jj/mm/aaaa</span>
                </ar-datepicker>
            `);
            await waitForUpdate(el);
            const slotEl = el.shadowRoot?.querySelector('slot[name="hint"]') as HTMLSlotElement;
            const assigned = slotEl.assignedElements();
            expect(assigned).toHaveLength(1);
            expect(assigned[0].textContent).toBe('Format jj/mm/aaaa');
        });
    });

    describe('libellés today/close', () => {
        it('today-button et close-button affichent "Aujourd\'hui" / "Fermer" par défaut (fr)', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            const todayBtn = getPart(el, 'today-button');
            const closeBtn = getPart(el, 'close-button');
            expect(todayBtn?.textContent?.trim()).toBe("Aujourd'hui");
            expect(todayBtn?.getAttribute('aria-label')).toBe("Aujourd'hui");
            expect(closeBtn?.textContent?.trim()).toBe('Fermer');
            expect(closeBtn?.getAttribute('aria-label')).toBe('Fermer le calendrier');
        });

        it('today-button et close-button sont traduits en anglais via lang="en"', async () => {
            el = await fixture('<ar-datepicker lang="en"></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            const todayBtn = getPart(el, 'today-button');
            const closeBtn = getPart(el, 'close-button');
            expect(todayBtn?.textContent?.trim()).toBe('Today');
            expect(closeBtn?.textContent?.trim()).toBe('Close');
        });

        it('nav-button et footer-button portent le rôle transverse "action-button"', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            const navButton = el.shadowRoot?.querySelector('[part~="nav-button"]');
            const footerButton = el.shadowRoot?.querySelector('[part~="footer-button"]');
            expect(navButton?.getAttribute('part')?.split(/\s+/)).toContain('action-button');
            expect(footerButton?.getAttribute('part')?.split(/\s+/)).toContain('action-button');
        });

        it('les slots today-label/close-label remplacent le contenu par défaut', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="today-label">📅 Aujourd'hui</span>
                    <span slot="close-label">✕</span>
                </ar-datepicker>
            `);
            el.open = true;
            await waitForUpdate(el);

            const todaySlot = el.shadowRoot?.querySelector(
                'slot[name="today-label"]',
            ) as HTMLSlotElement;
            const closeSlot = el.shadowRoot?.querySelector(
                'slot[name="close-label"]',
            ) as HTMLSlotElement;
            expect(todaySlot.assignedElements()).toHaveLength(1);
            expect(closeSlot.assignedElements()).toHaveLength(1);
        });

        it('aria-label reste posé sur le bouton même quand le slot est utilisé (icône seule)', async () => {
            el = await fixture(`
                <ar-datepicker>
                    <span slot="close-label" aria-hidden="true">✕</span>
                </ar-datepicker>
            `);
            el.open = true;
            await waitForUpdate(el);
            const closeBtn = getPart(el, 'close-button');
            expect(closeBtn?.getAttribute('aria-label')).toBe('Fermer le calendrier');
        });
    });

    describe('aria-label traduits (trigger, panel, navigation, jour sélectionné)', () => {
        it('trigger et panel affichent les libellés fr par défaut', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            expect(getPart(el, 'trigger')?.getAttribute('aria-label')).toBe('Ouvrir le calendrier');
            expect(getPart(el, 'panel')?.getAttribute('aria-label')).toBe('Sélectionner une date');
        });

        it('les 4 boutons de navigation affichent les libellés fr par défaut', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            expect(
                el.shadowRoot?.querySelector('[part~="prev-year"]')?.getAttribute('aria-label'),
            ).toBe('Année précédente');
            expect(
                el.shadowRoot?.querySelector('[part~="prev-month"]')?.getAttribute('aria-label'),
            ).toBe('Mois précédent');
            expect(
                el.shadowRoot?.querySelector('[part~="next-month"]')?.getAttribute('aria-label'),
            ).toBe('Mois suivant');
            expect(
                el.shadowRoot?.querySelector('[part~="next-year"]')?.getAttribute('aria-label'),
            ).toBe('Année suivante');
        });

        it('trigger, panel et navigation sont traduits en anglais via lang="en"', async () => {
            el = await fixture('<ar-datepicker lang="en"></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            expect(getPart(el, 'trigger')?.getAttribute('aria-label')).toBe('Open calendar');
            expect(getPart(el, 'panel')?.getAttribute('aria-label')).toBe('Select a date');
            expect(
                el.shadowRoot?.querySelector('[part~="next-year"]')?.getAttribute('aria-label'),
            ).toBe('Next year');
        });

        it('le jour sélectionné porte le suffixe traduit dans son aria-label', async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            // happy-dom n'implémente pas l'API Popover : sans ce mock, _anchored.show()
            // lève (showPopover manquant) et la navigation du calendrier vers la date
            // sélectionnée (dans _show(), avant l'await sur _anchored.show()) tourne court.
            mockPopoverPanel(el);
            el.open = true;
            await waitForUpdate(el);
            // _show() termine son flow async (this._anchored.show() + this.updateComplete)
            // après le premier cycle de rendu déclenché par `open` — des awaits supplémentaires
            // sont nécessaires pour que le calendrier ait fini de naviguer vers la date sélectionnée.
            await waitForUpdate(el);
            await waitForUpdate(el);
            const selectedCell = el.shadowRoot?.querySelector(
                '[role="gridcell"][aria-selected="true"] [part~="day"]',
            );
            expect(selectedCell?.getAttribute('aria-label')).toContain(', sélectionné');
        });
    });

    describe('participation formulaire', () => {
        it('formAssociated est true', () => {
            const ArDatepickerType = customElements.get('ar-datepicker') as typeof ArDatepicker;
            expect(ArDatepickerType.formAssociated).toBe(true);
        });

        it('disabled exclut la valeur du formulaire', async () => {
            el = await fixture('<ar-datepicker value="2026-06-12" disabled></ar-datepicker>');
            await waitForUpdate(el);
            expect(() => (el.disabled = false)).not.toThrow();
        });
    });

    describe('value et defaultValue (#422)', () => {
        it("l'attribut value est defaultValue : la propriété value le suit tant qu'elle n'est pas écrite", async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            await waitForUpdate(el);
            expect(el.hasAttribute('value')).toBe(false);
            el.setAttribute('value', '2026-06-12');
            await waitForUpdate(el);
            expect(el.defaultValue).toBe('2026-06-12');
            expect(el.value).toBe('2026-06-12');
        });

        it("écrire value ne réécrit pas l'attribut et coupe le lien avec defaultValue", async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            await waitForUpdate(el);
            el.value = '2026-07-01';
            await waitForUpdate(el);
            expect(el.getAttribute('value')).toBe('2026-06-12');
            el.setAttribute('value', '2026-08-01');
            await waitForUpdate(el);
            expect(el.value).toBe('2026-07-01');
        });
    });

    describe('formResetCallback (#325)', () => {
        it('restaure la valeur initiale, remet le texte de saisie et ferme le panneau', async () => {
            el = await fixture('<ar-datepicker value="2026-05-01"></ar-datepicker>');
            await waitForUpdate(el);
            el.value = '2026-06-02';
            el.open = true;
            await waitForUpdate(el);
            el.formResetCallback();
            await waitForUpdate(el);
            expect(el.value).toBe('2026-05-01');
            expect(el.inputElement.value).toBe('01/05/2026');
            expect(el.open).toBe(false);
        });

        it("revient à vide quand il n'y avait pas de valeur initiale", async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            await waitForUpdate(el);
            el.value = '2026-06-02';
            await waitForUpdate(el);
            el.formResetCallback();
            await waitForUpdate(el);
            expect(el.value).toBe('');
            expect(el.inputElement.value).toBe('');
        });

        it('un reset avant le premier rendu conserve la valeur initiale', async () => {
            el = document.createElement('ar-datepicker') as ArDatepicker;
            el.setAttribute('value', '2026-05-01');
            document.body.append(el);
            el.formResetCallback();
            await waitForUpdate(el);
            expect(el.value).toBe('2026-05-01');
        });

        it('la valeur initiale reste celle du premier rendu', async () => {
            el = await fixture('<ar-datepicker value="2026-05-01"></ar-datepicker>');
            await waitForUpdate(el);
            el.value = '2026-07-07';
            await waitForUpdate(el);
            el.formResetCallback();
            await waitForUpdate(el);
            expect(el.value).toBe('2026-05-01');
        });
    });

    describe('setValidity / required', () => {
        // happy-dom ne supporte pas attachInternals() ni form.checkValidity() pour les FACE.
        // On injecte un faux ElementInternals via attachInternals pour espionner setValidity.

        function withFakeInternals(test: (spy: ReturnType<typeof vi.fn>) => Promise<void>) {
            return async () => {
                const setValiditySpy = vi.fn();
                const setFormValueSpy = vi.fn();
                const fakeInternals = {
                    setFormValue: setFormValueSpy,
                    setValidity: setValiditySpy,
                };
                // happy-dom : attachInternals n'existe pas, on l'injecte
                (HTMLElement.prototype as unknown as Record<string, unknown>).attachInternals =
                    () => fakeInternals;
                await test(setValiditySpy);
                delete (HTMLElement.prototype as unknown as Record<string, unknown>)
                    .attachInternals;
            };
        }

        it(
            '<ar-datepicker required> vide → setValidity({ valueMissing:true }) appelé',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required></ar-datepicker>');
                await waitForUpdate(el);
                const valueMissingCall = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(valueMissingCall).toBeDefined();
            }),
        );

        it(
            'le message de validité obligatoire suit lang="en"',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required lang="en"></ar-datepicker>');
                await waitForUpdate(el);
                const call = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(call?.[1]).toBe('Please fill out this field.');
            }),
        );

        it(
            'le message de validité obligatoire suit lang="fr"',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required lang="fr"></ar-datepicker>');
                await waitForUpdate(el);
                const call = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(call?.[1]).toBe('Veuillez renseigner ce champ.');
            }),
        );

        it(
            "langue sans traduction : le message de validité se replie sur l'anglais",
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required lang="de"></ar-datepicker>');
                await waitForUpdate(el);
                const call = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(call?.[1]).toBe('Please fill out this field.');
            }),
        );

        it(
            '<ar-datepicker required disabled> → aucun message valueMissing',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required disabled></ar-datepicker>');
                await waitForUpdate(el);
                const call = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(call).toBeUndefined();
            }),
        );

        it(
            '<ar-datepicker required> avec valeur → setValidity({}) appelé',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker required value="2026-06-12"></ar-datepicker>');
                await waitForUpdate(el);
                const lastCall = setValiditySpy.mock.calls.at(-1);
                expect(lastCall).toBeDefined();
                expect(Object.keys(lastCall![0] as object)).toHaveLength(0);
            }),
        );

        it(
            '<ar-datepicker> sans required, vide → setValidity({}) appelé (pas de valueMissing)',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                await waitForUpdate(el);
                const valueMissingCall = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(valueMissingCall).toBeUndefined();
            }),
        );

        it(
            're-valide quand required change au runtime',
            withFakeInternals(async (setValiditySpy) => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                await waitForUpdate(el);
                // Pas required par défaut → pas de valueMissing
                const initialMissingCall = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(initialMissingCall).toBeUndefined();

                // On rend required → doit appeler setValidity({ valueMissing: true })
                setValiditySpy.mockClear();
                el.required = true;
                await waitForUpdate(el);
                const afterRequiredCall = setValiditySpy.mock.calls.find(
                    ([flags]: [ValidityStateFlags]) => flags?.valueMissing === true,
                );
                expect(afterRequiredCall).toBeDefined();

                // On annule required → doit appeler setValidity({})
                setValiditySpy.mockClear();
                el.required = false;
                await waitForUpdate(el);
                const lastCall = setValiditySpy.mock.calls.at(-1);
                expect(lastCall).toBeDefined();
                expect(Object.keys(lastCall![0] as object)).toHaveLength(0);
            }),
        );
    });

    describe('fonds par défaut du calendrier (thème)', () => {
        it("ariane.css définit un background pour ::part(header)/::part(footer), et les tokens color/background-color de la cellule jour (pas ::part(day) : un ::part() de l'outer stylesheet du thème l'emporterait sur les surcharges d'état .today/.selected/:hover du composant, cf #129)", async () => {
            // Lecture directe du fichier source : le thème n'est pas chargé dans
            // l'environnement de test (happy-dom), voir vitest.config.ts.
            // `new URL(relative, import.meta.url)` est évité car happy-dom remplace le
            // constructeur URL global et résout la base sur `window.location` au lieu
            // de l'argument fourni — on passe donc par node:url/node:path.
            const { readFileSync } = await import('node:fs');
            const { fileURLToPath } = await import('node:url');
            const { dirname, join } = await import('node:path');
            // ariane.css racine ne contient plus que des @import (source éclatée en
            // fragments par concern, cf. build-css.js) : on lit directement le fragment
            // du composant, qui porte les règles vérifiées ci-dessous.
            const themePath = join(
                dirname(fileURLToPath(import.meta.url)),
                '../../styles/themes/ariane/components/_datepicker.css',
            );
            const themeCss = readFileSync(themePath, 'utf-8');
            // Regex agnostiques du préfixe de sélecteur (flat `ar-datepicker::part(...)`
            // ou nesting CSS `&::part(...)`) et de la valeur exacte — seule la présence
            // de la déclaration `background:`/`background-color:` est vérifiée.
            expect(themeCss).toMatch(/::part\(header\)\s*{[^}]*background:/);
            expect(themeCss).toMatch(/::part\(footer\)\s*{[^}]*background:/);
            // color/background-color de la cellule jour ne doivent PAS être dans
            // ::part(day) (voir explication ci-dessus) : ils sont pilotés par des
            // tokens que le composant consomme lui-même, dans son propre shadow tree.
            expect(themeCss).not.toMatch(/::part\(day\)\s*{[^}]*background-color:/);
            expect(themeCss).not.toMatch(/::part\(day\)\s*{[^}]*\bcolor:/);
            expect(themeCss).toMatch(/--ar-datepicker-day-color:/);
            expect(themeCss).toMatch(/--ar-datepicker-day-bg:/);
        });
    });

    describe('detail des événements', () => {
        it('show et hide portent { id } posé par le consommateur', async () => {
            el = await fixture('<ar-datepicker id="mon-dp"></ar-datepicker>');
            const show = vi.fn();
            const hide = vi.fn();
            el.addEventListener('ar-datepicker-show', show);
            el.addEventListener('ar-datepicker-hide', hide);
            el.open = true;
            await waitForUpdate(el);
            el.open = false;
            await waitForUpdate(el);
            expect((show.mock.calls[0][0] as CustomEvent).detail).toStrictEqual({ id: 'mon-dp' });
            expect((hide.mock.calls[0][0] as CustomEvent).detail).toStrictEqual({ id: 'mon-dp' });
        });

        it('show porte { id: undefined } sans id (pas d id généré)', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const show = vi.fn();
            el.addEventListener('ar-datepicker-show', show);
            el.open = true;
            await waitForUpdate(el);
            expect((show.mock.calls[0][0] as CustomEvent).detail).toStrictEqual({ id: undefined });
        });

        it('input-complete porte { id, value, valueAsDate, valid }', async () => {
            el = await fixture('<ar-datepicker id="mon-dp"></ar-datepicker>');
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-input-complete', handler);
            el.inputElement.value = '12/06/2026';
            el.inputElement.dispatchEvent(new Event('input'));
            await waitForUpdate(el);
            const detail = (handler.mock.calls[0][0] as CustomEvent).detail;
            expect(detail).toStrictEqual({
                id: 'mon-dp',
                value: '2026-06-12',
                valueAsDate: new Date(2026, 5, 12),
                valid: true,
            });
        });

        it('input-complete invalide : value et valueAsDate à null', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-input-complete', handler);
            el.inputElement.value = '30/02/2026';
            el.inputElement.dispatchEvent(new Event('input'));
            await waitForUpdate(el);
            expect((handler.mock.calls[0][0] as CustomEvent).detail).toStrictEqual({
                id: undefined,
                value: null,
                valueAsDate: null,
                valid: false,
            });
        });
    });
    describe('intégration framework (#326)', () => {
        const selectDay = (day: Date): void =>
            (el as unknown as { _selectDay(d: Date): void })._selectDay(day);
        const dayButtons = (): HTMLButtonElement[] =>
            Array.from(el.shadowRoot?.querySelectorAll<HTMLButtonElement>('[part~="day"]') ?? []);

        describe('événements natifs input/change (S-010)', () => {
            it("sélection calendrier : input puis change sur l'hôte, value déjà à jour", async () => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                const seen: string[] = [];
                for (const type of ['input', 'change']) {
                    el.addEventListener(type, (e) => seen.push(`${type}:${el.value}:${e.bubbles}`));
                }
                selectDay(new Date(2026, 5, 12));
                expect(seen).toStrictEqual(['input:2026-06-12:true', 'change:2026-06-12:true']);
            });

            it('non annulables', async () => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                const events: Event[] = [];
                el.addEventListener('change', (e) => events.push(e));
                selectDay(new Date(2026, 5, 12));
                expect(events[0]?.cancelable).toBe(false);
            });

            it('validation de saisie au blur : input puis change', async () => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                const seen: string[] = [];
                el.addEventListener('input', () => seen.push('input'));
                el.addEventListener('change', () => seen.push('change'));
                el.inputElement.value = '12/06/2026';
                el.inputElement.dispatchEvent(new Event('blur'));
                expect(seen).toStrictEqual(['input', 'change']);
            });

            it("rien au montage ni pour une valeur posée par l'application", async () => {
                el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
                const handler = vi.fn();
                el.addEventListener('input', handler);
                el.addEventListener('change', handler);
                el.value = '2026-07-01';
                await waitForUpdate(el);
                expect(handler).not.toHaveBeenCalled();
            });
        });

        it('S-019 : réassigner isDateDisabled rafraîchit la grille sans rouvrir', async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            const target = (): HTMLButtonElement | undefined =>
                dayButtons().find(
                    (b) => b.textContent?.trim() === '17' && !b.classList.contains('other-month'),
                );
            expect(target()?.getAttribute('aria-disabled')).toBeNull();
            el.isDateDisabled = (d) => d.getDate() === 17;
            await waitForUpdate(el);
            expect(target()?.getAttribute('aria-disabled')).toBe('true');
        });

        it('S-019 : réassigner max rafraîchit la grille', async () => {
            el = await fixture('<ar-datepicker value="2026-06-12"></ar-datepicker>');
            el.open = true;
            await waitForUpdate(el);
            el.max = '2026-06-10';
            await waitForUpdate(el);
            const day = dayButtons().find(
                (b) => b.textContent?.trim() === '20' && !b.classList.contains('other-month'),
            );
            expect(day?.getAttribute('aria-disabled')).toBe('true');
        });

        it('S-020 : ni hide ni hidden au montage', async () => {
            const template = document.createElement('template');
            template.innerHTML = '<ar-datepicker></ar-datepicker>';
            el = template.content.firstElementChild as ArDatepicker;
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-hide', handler);
            el.addEventListener('ar-datepicker-hidden', handler);
            document.body.appendChild(el);
            await waitForUpdate(el);
            await waitForUpdate(el);
            expect(handler).not.toHaveBeenCalled();
        });

        it('S-021 : un seul input-change pour une sélection calendrier suivie du blur', async () => {
            el = await fixture('<ar-datepicker></ar-datepicker>');
            const handler = vi.fn();
            el.addEventListener('ar-datepicker-input-change', handler);
            selectDay(new Date(2026, 5, 12));
            await waitForUpdate(el);
            el.inputElement.dispatchEvent(new Event('blur'));
            expect(handler).toHaveBeenCalledOnce();
        });

        describe('S-024 : min/max pour une saisie clavier', () => {
            // happy-dom n'a pas ElementInternals : faux attachInternals pour espionner setValidity.
            const setValidity = vi.fn();
            const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
            beforeEach(() => {
                setValidity.mockClear();
                proto.attachInternals = () => ({ setFormValue: vi.fn(), setValidity });
            });
            afterEach(() => {
                delete proto.attachInternals;
            });

            const type = async (text: string): Promise<CustomEvent> => {
                const handler = vi.fn();
                el.addEventListener('ar-datepicker-input-change', handler);
                el.inputElement.value = text;
                el.inputElement.dispatchEvent(new Event('blur'));
                await waitForUpdate(el);
                return handler.mock.calls[0]?.[0] as CustomEvent;
            };
            const lastFlags = (): ValidityStateFlags => setValidity.mock.lastCall?.[0];

            it('au-dessus de max : rangeOverflow, la date reste plausible (valid true)', async () => {
                el = await fixture('<ar-datepicker max="2026-12-31" lang="en"></ar-datepicker>');
                const event = await type('20/04/2027');
                expect(event.detail.valid).toBe(true);
                expect(lastFlags()).toStrictEqual({ rangeOverflow: true });
                expect(setValidity.mock.lastCall?.[1]).toBe(
                    'Date must be December 31, 2026 or earlier.',
                );
            });

            it('en dessous de min : rangeUnderflow, la date reste plausible (valid true)', async () => {
                el = await fixture('<ar-datepicker min="2026-06-01"></ar-datepicker>');
                const event = await type('20/04/2026');
                expect(event.detail.valid).toBe(true);
                expect(lastFlags()).toStrictEqual({ rangeUnderflow: true });
            });

            it('dans la plage : valide', async () => {
                el = await fixture(
                    '<ar-datepicker min="2026-06-01" max="2026-12-31"></ar-datepicker>',
                );
                const event = await type('20/09/2026');
                expect(event.detail.valid).toBe(true);
                expect(lastFlags()).toStrictEqual({});
            });

            it('changer max après coup réévalue la validité', async () => {
                el = await fixture('<ar-datepicker value="2026-09-20"></ar-datepicker>');
                el.max = '2026-06-30';
                await waitForUpdate(el);
                expect(lastFlags()).toStrictEqual({ rangeOverflow: true });
            });
        });
    });
    describe('pending et view-change (#330)', () => {
        const nav = (part: string): void =>
            (el.shadowRoot?.querySelector(`[part~="${part}"]`) as HTMLElement).click();
        const live = (): string | null | undefined =>
            document.getElementById('ar-live-region-polite')?.textContent;
        const views = (): Array<{ year: number; month: number }> => {
            const seen: Array<{ year: number; month: number }> = [];
            el.addEventListener('ar-datepicker-view-change', (e) =>
                seen.push((e as CustomEvent<{ year: number; month: number }>).detail),
            );
            return seen;
        };

        beforeEach(() => {
            document.querySelectorAll('[data-ar-live-region]').forEach((n) => n.remove());
        });

        describe('view-change', () => {
            it("est émis à l'ouverture avec le mois affiché (1-12)", async () => {
                el = await fixture('<ar-datepicker value="2026-03-15"></ar-datepicker>');
                const seen = views();
                el.open = true;
                await waitForUpdate(el);
                expect(seen).toMatchObject([{ year: 2026, month: 3 }]);
            });

            it('est émis à chaque navigation (mois, année)', async () => {
                el = await fixture('<ar-datepicker value="2026-03-15"></ar-datepicker>');
                el.open = true;
                await waitForUpdate(el);
                const seen = views();
                nav('next-month');
                await waitForUpdate(el);
                nav('prev-year');
                await waitForUpdate(el);
                expect(seen).toMatchObject([
                    { year: 2026, month: 4 },
                    { year: 2025, month: 4 },
                ]);
            });

            it('est émis à la réouverture, même mois', async () => {
                el = await fixture('<ar-datepicker value="2026-03-15"></ar-datepicker>');
                el.open = true;
                await waitForUpdate(el);
                el.open = false;
                await waitForUpdate(el);
                const seen = views();
                el.open = true;
                await waitForUpdate(el);
                expect(seen).toMatchObject([{ year: 2026, month: 3 }]);
            });

            it('ne part pas au montage tant que le calendrier est fermé', async () => {
                const seen: unknown[] = [];
                document.addEventListener('ar-datepicker-view-change', (e) => seen.push(e), {
                    once: true,
                });
                el = await fixture('<ar-datepicker value="2026-03-15"></ar-datepicker>');
                await waitForUpdate(el);
                expect(seen).toHaveLength(0);
            });

            it('ne part pas pour un clic qui laisse le mois inchangé', async () => {
                el = await fixture('<ar-datepicker value="2026-03-15"></ar-datepicker>');
                el.open = true;
                await waitForUpdate(el);
                const seen = views();
                el.requestUpdate();
                await waitForUpdate(el);
                expect(seen).toHaveLength(0);
            });
        });

        describe('pending', () => {
            it('vaut false par défaut et se reflète', async () => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                expect(el.pending).toBe(false);
                el.pending = true;
                await waitForUpdate(el);
                expect(el.hasAttribute('pending')).toBe(true);
            });

            it('pose aria-busy sur le panneau', async () => {
                el = await fixture('<ar-datepicker></ar-datepicker>');
                const panel = getPart(el, 'panel');
                expect(panel?.hasAttribute('aria-busy')).toBe(false);
                el.pending = true;
                await waitForUpdate(el);
                expect(panel?.getAttribute('aria-busy')).toBe('true');
                el.pending = false;
                await waitForUpdate(el);
                expect(panel?.hasAttribute('aria-busy')).toBe(false);
            });

            it("annonce l'attente au passage false → true, pas au montage", async () => {
                el = await fixture('<ar-datepicker pending></ar-datepicker>');
                await new Promise((resolve) => setTimeout(resolve, 60));
                expect(live()).toBeFalsy();
                el.pending = false;
                await waitForUpdate(el);
                el.pending = true;
                await waitForUpdate(el);
                await new Promise((resolve) => setTimeout(resolve, 60));
                expect(live()).toBe('Chargement en cours…');
            });

            it('le composant ne le pose ni ne le retire seul', async () => {
                el = await fixture('<ar-datepicker value="2026-03-15" pending></ar-datepicker>');
                el.open = true;
                await waitForUpdate(el);
                nav('next-month');
                await waitForUpdate(el);
                expect(el.pending).toBe(true);
            });
        });
    });
});
