import { html, nothing, type TemplateResult, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { warn } from '../../utils/warn.js';
import { announceA11y, clearA11yRegion } from '../../a11y/announce-a11y.js';
import styles from './charcounter.styles.js';
import { LocalizeController } from '../../controllers/localize.controller.js';
import { ArianeElement } from '../../base/ariane-element.js';
import { getElementByIdInRoot } from '../../utils/get-element-by-id.js';

export type CharcounterState = 'normal' | 'warning' | 'error';

type CounterField = HTMLInputElement | HTMLTextAreaElement;

interface ValueWatch {
    before: PropertyDescriptor | undefined;
    mine: PropertyDescriptor;
    listeners: Set<() => void>;
}

/** Un seul `value` enveloppé par champ, partagé par tous les compteurs qui le suivent. */
const valueWatches = new WeakMap<CounterField, ValueWatch>();

/**
 * Un `value` posé par programme (modèle d'un framework, donnée chargée) n'émet aucun événement
 * `input`, et la plateforme n'offre ni observateur ni événement pour ce cas. Le champ voit donc son
 * `value` enveloppé, sur l'instance seulement, jusqu'au départ du dernier compteur. Un `value`
 * propre au champ (suivi de valeur de React) est conservé et appelé.
 */
function watchValue(field: CounterField, listener: () => void): void {
    const existing = valueWatches.get(field);
    if (existing) {
        existing.listeners.add(listener);
        return;
    }
    let owner: object | null = field;
    let inherited: PropertyDescriptor | undefined;
    while (owner && !(inherited = Object.getOwnPropertyDescriptor(owner, 'value'))) {
        owner = Object.getPrototypeOf(owner);
    }
    if (!inherited?.get || !inherited.set || !inherited.configurable) return;
    const { get, set } = inherited;
    const listeners = new Set([listener]);
    const mine: PropertyDescriptor = {
        configurable: true,
        enumerable: inherited.enumerable ?? false,
        get() {
            return get.call(this);
        },
        set(value: string) {
            set.call(field, value);
            listeners.forEach((notify) => notify());
        },
    };
    valueWatches.set(field, {
        before: Object.getOwnPropertyDescriptor(field, 'value'),
        mine,
        listeners,
    });
    Object.defineProperty(field, 'value', mine);
}

function unwatchValue(field: CounterField, listener: () => void): void {
    const watch = valueWatches.get(field);
    if (!watch) return;
    watch.listeners.delete(listener);
    if (watch.listeners.size > 0) return;
    valueWatches.delete(field);
    // Si le framework a redéfini `value` depuis, son descripteur reste en place.
    if (Object.getOwnPropertyDescriptor(field, 'value')?.set !== watch.mine.set) return;
    if (watch.before) Object.defineProperty(field, 'value', watch.before);
    else delete (field as { value?: string }).value;
}

/**
 * @summary Affiche le nombre de caractères restants pour un champ de texte, et prévient avant d'atteindre la limite.
 * @localized
 *
 * Observe un `<textarea>` ou `<input>` via `for="id"` et affiche le décompte.
 * Passe en état `warning` puis `error` quand la limite approche ou est dépassée.
 * Utiliser `aria-describedby` sur le champ pour lier le counter aux lecteurs d'écran.
 *
 * @slot warning-icon - Icône affichée en état warning.
 * @slot error-icon   - Icône affichée en état error.
 *
 * @csspart charcounter - Racine du composant.
 * @csspart count     - Le bloc chiffre + label.
 * @csspart count--warning - Le bloc chiffre + label en état warning (variante d'état de `count`).
 * @csspart count--error - Le bloc chiffre + label en état error (variante d'état de `count`).
 * @csspart remaining - Le chiffre des caractères restants.
 * @csspart label     - Le texte après le chiffre (ex: "restants").
 *
 * @cssprop --ar-charcounter-warning-weight - Graisse du texte en état warning. Repli `700` si aucun thème n'est chargé — seul signal garanti d'état en l'absence des slots d'icône.
 * @cssprop --ar-charcounter-error-weight - Graisse du texte en état error. Repli `700` si aucun thème n'est chargé.
 *
 * @cssState warning - Le nombre de caractères restants approche la limite.
 * @cssState error   - La limite de caractères est dépassée.
 *
 * @tagname ar-charcounter
 */
export class ArCharcounter extends ArianeElement {
    static override styles = [styles];
    private static _idCounter = 0;
    private readonly localize = new LocalizeController(this);

    /** ID du champ observé. Requis. */
    @property({ attribute: 'for', reflect: true }) htmlFor: string | undefined;

    /** Limite de caractères. Requis. */
    @property({ type: Number, reflect: true }) max: number | undefined;

    /** Nombre de caractères restants déclenchant l'état warning. */
    @property({ attribute: 'warn-threshold', reflect: true, type: Number }) warnThreshold = 20;

    /**
     * Texte affiché après le chiffre. Accepte "singulier|pluriel". Traduit automatiquement selon
     * `lang` si non personnalisé.
     */
    @property({ attribute: 'unit-label', reflect: true, useDefault: true })
    unitLabel: string | undefined = undefined;

    private _count = 0;
    private _state: CharcounterState = 'normal';
    private _errorAnnounceTimer: ReturnType<typeof setTimeout> | undefined;

    private _field: (HTMLInputElement | HTMLTextAreaElement) | null = null;
    private _form: HTMLFormElement | null = null;
    private _fieldWatcher: MutationObserver | undefined;
    private _describedbyWatcher: MutationObserver | undefined;
    private _resetTimer: ReturnType<typeof setTimeout> | undefined;
    private _warnedMissingFor: string | undefined;
    private _errorCount: number | undefined;

    /** État courant. Readonly — piloté par le composant. */
    get state(): CharcounterState {
        return this._state;
    }

    override connectedCallback(): void {
        super.connectedCallback();
        if (!this.htmlFor) {
            warn('ar-charcounter', "l'attribut for est requis.");
        }
        if (this.max === undefined) {
            warn('ar-charcounter', "l'attribut max est requis.");
        }
        if (this.warnThreshold <= 0) {
            warn('ar-charcounter', 'warn-threshold doit être supérieur à 0.');
        }
        // Attach to the field before the first render so that render() can read
        // the initial field value without needing a second update cycle.
        this._attachField();
    }

    override updated(changed: PropertyValues<this>): void {
        // Déjà rattaché au bon champ (connectedCallback, avant le premier rendu) : rien à refaire.
        if (changed.has('htmlFor') && !(this._field && this._field === this._resolveField())) {
            this._detachField();
            // Defer to next microtask so that requestUpdate() (called in _attachField)
            // runs after _$didUpdate() finishes its change-in-update check.
            queueMicrotask(() => {
                if (!this.isConnected) return;
                this._attachField();
            });
        }
        if (changed.has('max') || changed.has('warnThreshold')) {
            this._computeState();
        }
        if (this._state !== this.getAttribute('state')) {
            this.setAttribute('state', this._state);
            this.toggleState('warning', this._state === 'warning');
            this.toggleState('error', this._state === 'error');
        }
    }

    override disconnectedCallback(): void {
        super.disconnectedCallback();
        clearTimeout(this._errorAnnounceTimer);
        this._detachField();
    }

    /**
     * Relit le champ observé et met à jour le décompte. Rarement utile : le compteur suit déjà la
     * saisie, `value` et `form.reset()`. À appeler après un texte inséré par `setRangeText()`, ou si
     * un framework remplace l'élément du champ (même `id`, nouvel élément).
     */
    refresh(): void {
        if (!this.isConnected || !this.htmlFor) return;
        const field = this._resolveField();
        if (field !== this._field) {
            this._detachField();
            this._attachField();
            return;
        }
        if (field) {
            this._bindForm(field);
            this._handleInput();
        }
    }

    private _resolveField(): (HTMLInputElement | HTMLTextAreaElement) | null {
        if (!this.htmlFor) return null;
        return getElementByIdInRoot(this, this.htmlFor) as
            HTMLInputElement | HTMLTextAreaElement | null;
    }

    private _attachField(): void {
        if (!this.htmlFor) return;
        const field = this._resolveField();
        if (!field) {
            if (this._warnedMissingFor !== this.htmlFor) {
                this._warnedMissingFor = this.htmlFor;
                warn(
                    'ar-charcounter',
                    `Aucun élément avec l'id "${this.htmlFor}" pour l'instant : le compteur se rattachera quand il apparaîtra.`,
                );
            }
            this._watchForField();
            return;
        }
        this._stopWatchingForField();
        this._field = field;
        this._count = field.value.length;
        this._computeState();
        // Un nouveau champ n'a pas encore les attributs : l'état peut être inchangé (champ remplacé).
        if (this._state !== 'normal') this._setLinkedAttributes(this._state);
        this._addAriaDescribedby(field);
        // Un gabarit de framework qui réécrit l'attribut retire notre id : le restaurer.
        this._describedbyWatcher = new MutationObserver(() => this._addAriaDescribedby(field));
        this._describedbyWatcher.observe(field, {
            attributes: true,
            attributeFilter: ['aria-describedby'],
        });
        this.requestUpdate();
        field.addEventListener('input', this._handleInput);
        watchValue(field, this._handleInput);
        this._bindForm(field);
    }

    /** Suit `reset` sur le formulaire courant du champ (il peut changer sans changer de champ). */
    private _bindForm(field: HTMLInputElement | HTMLTextAreaElement): void {
        if (field.form === this._form) return;
        this._form?.removeEventListener('reset', this._handleFormReset);
        this._form = field.form;
        this._form?.addEventListener('reset', this._handleFormReset);
    }

    private _detachField(): void {
        this._stopWatchingForField();
        clearTimeout(this._resetTimer);
        this._form?.removeEventListener('reset', this._handleFormReset);
        this._form = null;
        if (!this._field) return;
        this._field.removeEventListener('input', this._handleInput);
        unwatchValue(this._field, this._handleInput);
        this._describedbyWatcher?.disconnect();
        this._describedbyWatcher = undefined;
        this._removeAriaDescribedby(this._field);
        this._clearLinkedAttributes();
        this._field = null;
    }

    /** Attend l'apparition du champ (rendu après le compteur, `v-if`, `@if`…). */
    private _watchForField(): void {
        if (this._fieldWatcher) return;
        this._fieldWatcher = new MutationObserver(() => {
            if (this._resolveField()) this._attachField();
        });
        this._fieldWatcher.observe(this.getRootNode(), { childList: true, subtree: true });
    }

    private _stopWatchingForField(): void {
        this._fieldWatcher?.disconnect();
        this._fieldWatcher = undefined;
    }

    private _ensureId(): string {
        if (!this.id) {
            this.id = `ar-charcounter-${++ArCharcounter._idCounter}`;
        }
        return this.id;
    }

    private _addAriaDescribedby(field: HTMLInputElement | HTMLTextAreaElement): void {
        const id = this._ensureId();
        const current = field.getAttribute('aria-describedby') ?? '';
        const ids = current.split(/\s+/).filter(Boolean);
        if (!ids.includes(id)) {
            ids.push(id);
            field.setAttribute('aria-describedby', ids.join(' '));
        }
    }

    private _removeAriaDescribedby(field: HTMLInputElement | HTMLTextAreaElement): void {
        const id = this.id;
        if (!id) return;
        const current = field.getAttribute('aria-describedby') ?? '';
        const ids = current.split(/\s+/).filter((i) => i !== id);
        if (ids.length > 0) {
            field.setAttribute('aria-describedby', ids.join(' '));
        } else {
            field.removeAttribute('aria-describedby');
        }
    }

    private readonly _handleInput = (): void => {
        if (!this._field) return;
        this._count = this._field.value.length;
        this._computeState();
        this.requestUpdate();
    };

    /** Le navigateur applique la remise à zéro après l'événement `reset` : relire à la tâche suivante. */
    private readonly _handleFormReset = (): void => {
        clearTimeout(this._resetTimer);
        this._resetTimer = setTimeout(() => this.refresh(), 0);
    };

    private _computeState(): void {
        if (this.max === undefined) return;
        const remaining = this.max - this._count;
        const warnLimit = this.warnThreshold;
        const prevState = this._state;

        let nextState: CharcounterState;
        if (remaining < 0) {
            nextState = 'error';
        } else if (remaining <= warnLimit) {
            nextState = 'warning';
        } else {
            nextState = 'normal';
        }

        if (nextState !== 'error') this._errorCount = undefined;
        if (nextState !== prevState) {
            this._state = nextState;
            if (nextState === 'error') this._errorCount = this._count;
            this._announceTransition(nextState, remaining);
            if (nextState === 'normal') {
                this._clearLinkedAttributes();
            } else {
                this._setLinkedAttributes(nextState);
            }
        } else if (nextState === 'error' && this._count !== this._errorCount) {
            this._errorCount = this._count;
            clearTimeout(this._errorAnnounceTimer);
            this._errorAnnounceTimer = setTimeout(() => {
                this._announceTransition(nextState, remaining);
            }, 300);
        }
    }

    /** Unité après le nombre : `unit-label` (« singulier|pluriel » facultatif) ou le terme traduit. */
    private _unit(count: number): string {
        const custom = this.unitLabel?.trim();
        if (!custom) return this.localize.term('charcounterRemaining', count);
        if (!custom.includes('|')) return custom;
        const [one, other] = custom.split('|');
        return new Intl.PluralRules(this.localize.lang()).select(count) === 'one' ? one : other;
    }

    private _announceTransition(state: CharcounterState, remaining: number): void {
        if (state === 'warning') {
            clearA11yRegion('assertive');
            announceA11y(`${remaining} ${this._unit(remaining)}`, 'polite');
        } else if (state === 'error') {
            const excess = Math.abs(remaining);
            announceA11y(this.localize.term('charcounterExcess', excess), 'assertive');
        } else {
            clearA11yRegion('assertive');
            clearA11yRegion('polite');
        }
    }

    private _setLinkedAttributes(state: CharcounterState): void {
        if (!this._field) return;
        this._field.setAttribute('data-ar-char-state', state);
        for (const lbl of Array.from((this._field as HTMLInputElement).labels ?? [])) {
            lbl.setAttribute('data-ar-char-state', state);
        }
    }

    private _clearLinkedAttributes(): void {
        if (!this._field) return;
        this._field.removeAttribute('data-ar-char-state');
        for (const lbl of Array.from((this._field as HTMLInputElement).labels ?? [])) {
            lbl.removeAttribute('data-ar-char-state');
        }
    }

    override render(): TemplateResult | typeof nothing {
        if (this.max === undefined) return nothing;
        const remaining = this.max - this._count;
        const label = this._unit(remaining);
        return html`
            <span part="charcounter">
                <slot name="warning-icon"></slot>
                <slot name="error-icon"></slot>
                <span part="count${this._state !== 'normal' ? ` count--${this._state}` : ''}">
                    <span part="remaining">${remaining}</span>
                    <span part="label">${label}</span>
                </span>
            </span>
        `;
    }
}
