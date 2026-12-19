/// <reference types="mocha" />
/**
 * Contrat commun à tout champ de formulaire `ar-*` (#422), en vrai navigateur : focus par `focus()`
 * et par `<label for>`, nom accessible, valeur par défaut et `form.reset()`. Chaque futur champ
 * ajoute une entrée à `FIELDS` et reprend ces tests.
 */
import { expect, fixture } from '@open-wc/testing';
import type { ArianeFormElement } from './ariane-form-element.js';
import '../components/datepicker/index.js';

interface FieldContract {
    tag: string;
    /** Deux valeurs valides distinctes, au format de l'attribut `value`. */
    first: string;
    second: string;
    /** Élément du shadow DOM qui doit recevoir le focus (le contrôle saisissable). */
    control: (el: HTMLElement) => HTMLElement;
}

const FIELDS: FieldContract[] = [
    {
        tag: 'ar-datepicker',
        first: '2026-03-01',
        second: '2026-04-01',
        control: (el) => el.shadowRoot!.querySelector<HTMLInputElement>('input')!,
    },
];

type Field = ArianeFormElement & HTMLElement & { value: string };

/** Approximation du calcul du nom accessible : `aria-labelledby`, puis `aria-label`, puis `<label>`. */
function accessibleName(control: HTMLElement): string {
    const text = (node: Node): string => {
        if (node instanceof HTMLSlotElement) {
            const assigned = node.assignedNodes({ flatten: true });
            return assigned.length ? assigned.map(text).join('') : (node.textContent ?? '');
        }
        if (node instanceof Element) return [...node.childNodes].map(text).join('');
        return node.textContent ?? '';
    };
    const root = control.getRootNode() as ShadowRoot | Document;
    const ids = control.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? [];
    if (ids.length) {
        const name = ids
            .map((id) => (root.getElementById(id) ? text(root.getElementById(id)!) : ''))
            .join(' ')
            .trim();
        if (name) return name;
    }
    const aria = control.getAttribute('aria-label')?.trim();
    if (aria) return aria;
    return [...((control as HTMLInputElement).labels ?? [])]
        .map((label) => text(label))
        .join(' ')
        .trim();
}

for (const field of FIELDS) {
    describe(`contrat des champs — ${field.tag}`, () => {
        describe('focus', () => {
            it('focus() donne le focus au contrôle interne', async () => {
                const form = await fixture<HTMLFormElement>(
                    `<form><${field.tag} name="f" label="Date"></${field.tag}></form>`,
                );
                const el = form.querySelector<HTMLElement>(field.tag)!;
                await (el as Field).updateComplete;
                el.focus();
                // Booléens : chai sérialise un élément dans son message d'échec, ce qui fige la page.
                expect(document.activeElement === el, 'hôte focalisé').to.equal(true);
                expect(
                    el.shadowRoot!.activeElement === field.control(el),
                    'contrôle interne',
                ).to.equal(true);
            });

            it('un clic sur un <label for> externe donne le focus au champ', async () => {
                const form = await fixture<HTMLFormElement>(
                    `<form><label for="f">Date de naissance</label><${field.tag} id="f" name="f"></${field.tag}></form>`,
                );
                const el = form.querySelector<HTMLElement>(field.tag)!;
                await (el as Field).updateComplete;
                form.querySelector('label')!.click();
                // Booléens : chai sérialise un élément dans son message d'échec, ce qui fige la page.
                expect(document.activeElement === el, 'hôte focalisé').to.equal(true);
                expect(
                    el.shadowRoot!.activeElement === field.control(el),
                    'contrôle interne',
                ).to.equal(true);
            });
        });

        describe('nom accessible', () => {
            it('la propriété label nomme le contrôle', async () => {
                const el = await fixture<HTMLElement>(
                    `<${field.tag} label="Date de naissance"></${field.tag}>`,
                );
                await (el as Field).updateComplete;
                expect(accessibleName(field.control(el))).to.equal('Date de naissance');
            });

            it('un <label for> externe nomme le contrôle quand ni label ni slot ne sont fournis', async () => {
                const form = await fixture<HTMLFormElement>(
                    `<form><label for="f">Date de naissance</label><${field.tag} id="f" name="f"></${field.tag}></form>`,
                );
                const el = form.querySelector<HTMLElement>(field.tag)!;
                await (el as Field).updateComplete;
                expect(accessibleName(field.control(el))).to.contain('Date de naissance');
            });
        });

        describe('valeur par défaut et form.reset()', () => {
            const mount = async (attrs: string) => {
                const form = await fixture<HTMLFormElement>(
                    `<form><${field.tag} name="f" ${attrs}></${field.tag}></form>`,
                );
                const el = form.querySelector<Field>(field.tag)!;
                await el.updateComplete;
                return { form, el };
            };

            it("form.reset() restaure la valeur de l'attribut posée au chargement", async () => {
                const { form, el } = await mount(`value="${field.first}"`);
                el.value = field.second;
                await el.updateComplete;
                form.reset();
                await el.updateComplete;
                expect(el.value).to.equal(field.first);
                expect(new FormData(form).get('f')).to.equal(field.first);
            });

            it("form.reset() restaure une valeur posée par l'attribut après le montage", async () => {
                const { form, el } = await mount('');
                el.setAttribute('value', field.first);
                await el.updateComplete;
                el.value = field.second;
                await el.updateComplete;
                form.reset();
                await el.updateComplete;
                expect(el.value).to.equal(field.first);
            });

            it('form.reset() sans valeur par défaut vide le champ', async () => {
                const { form, el } = await mount('');
                el.value = field.first;
                await el.updateComplete;
                form.reset();
                await el.updateComplete;
                expect(el.value).to.equal('');
            });

            it("écrire la propriété value ne réécrit pas l'attribut (l'attribut est la valeur par défaut)", async () => {
                const { el } = await mount(`value="${field.first}"`);
                el.value = field.second;
                await el.updateComplete;
                expect(el.getAttribute('value')).to.equal(field.first);
            });

            it('defaultValue reflète l’attribut value', async () => {
                const { el } = await mount(`value="${field.first}"`);
                expect((el as unknown as { defaultValue: string }).defaultValue).to.equal(
                    field.first,
                );
                el.setAttribute('value', field.second);
                expect((el as unknown as { defaultValue: string }).defaultValue).to.equal(
                    field.second,
                );
            });
        });
    });
}
