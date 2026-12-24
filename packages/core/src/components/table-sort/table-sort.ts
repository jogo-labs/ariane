import { html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import styles from './table-sort.styles.js';
import { announceA11y } from '../../a11y/announce-a11y.js';
import { warn } from '../../utils/warn.js';
import { emitEvent, type ArEventDetail } from '../../utils/emit-event.js';
import { LocalizeController } from '../../controllers/localize.controller.js';
import { ArianeElement } from '../../base/ariane-element.js';
import { defineInternalTooltip } from '../../internal/tooltip-internal.js';

export type TableSortType = 'alpha' | 'numeric' | 'date';
export type TableSortOrder = 'none' | 'asc' | 'desc';

/** Détail de l'événement `ar-table-sort-change` */
export interface ArTableSortChangeDetail extends ArEventDetail {
    type: TableSortType;
    currentOrder: TableSortOrder;
    requestedOrder: TableSortOrder;
    columnLabel: string;
}

const CYCLE: TableSortOrder[] = ['none', 'asc', 'desc'];

function nextOrder(current: TableSortOrder): TableSortOrder {
    return CYCLE[(CYCLE.indexOf(current) + 1) % CYCLE.length];
}

/**
 * @summary Affiche un indicateur de tri sur un entête de colonne, avec confirmation asynchrone du résultat. À utiliser pour trier une liste de données côté serveur ou après un traitement asynchrone.
 * @display demo
 * @localized
 *
 * Placer à l'intérieur d'un `<th>`. Le composant met à jour `aria-sort` et `scope="col"` sur
 * le `<th>` ancêtre. Appeler `confirm()` après un tri réussi, ou `reject()` en cas d'échec.
 *
 * @slot - Libellé de la colonne.
 *
 * @csspart sort-button    - Le bouton déclencheur.
 * @csspart action-button - Porté par `sort-button` : bouton qui déclenche une action ponctuelle.
 * @csspart indicator - L'icône de direction de tri.
 *
 * @cssprop --ar-table-sort-indicator-size - Taille de l'icône indicateur asc / desc.
 * @cssprop --ar-table-sort-indicator-color - Couleur état neutre.
 * @cssprop --ar-table-sort-indicator-active-color - Couleur état actif (asc/desc).
 * @cssprop --ar-table-sort-indicator-pending-color - Couleur état pending.
 *
 * @cssState pending - Un tri a été demandé et attend confirmation.
 *
 * @event {CustomEvent<{ id: string | undefined; type: TableSortType; currentOrder: TableSortOrder; requestedOrder: TableSortOrder; columnLabel: string }>} ar-table-sort-change - Émis au clic quand pending est false.
 *
 * @tagname ar-table-sort
 */
export class ArTableSort extends ArianeElement {
    static override styles = [styles];

    /** Type de tri — influe sur les labels accessibles. */
    @property({ reflect: true }) type: TableSortType = 'alpha';

    /**
     * Ordre actuel. Pilotable par l'application (`el.order = …`) ou via `confirm()` / `reject()`.
     * L'affecter, même à la même valeur, répond à la demande de tri en attente : `pending` est
     * levé et le résultat annoncé (`sortApplied` si `order` est l'ordre demandé, sinon `sortFailed`).
     */
    @property({ reflect: true, hasChanged: () => true }) order: TableSortOrder = 'none';

    /**
     * Vrai quand un tri a été demandé et attend confirmation. Le composant le pose au clic ; il
     * se lève par `confirm()`, `reject()`, `reset()`, en affectant `order` ou en le remettant à
     * `false`. L'attente est annoncée (`sortPending`) au passage à `true`. Levé par l'application,
     * le résultat est annoncé : `sortApplied` si `order` est devenu l'ordre demandé, sinon
     * `sortFailed`. Posé sans clic, aucun résultat n'est annoncé.
     */
    @property({ reflect: true, type: Boolean }) pending = false;

    private _pendingOrder: TableSortOrder | null = null;
    private readonly _buttonId = `ar-ts-btn-${crypto.randomUUID().slice(0, 8)}`;
    private readonly localize = new LocalizeController(this);

    override connectedCallback(): void {
        // Tooltip interne sous un tag privé (`ariane-internal-tooltip`, cf. internal/tooltip-internal.ts) :
        // ni collision de préfixe, ni enregistrement à l'import de `/headless`. Même tag dans
        // le template de `render()` et dans `table-sort.styles.ts`.
        defineInternalTooltip();
        super.connectedCallback();
        this._syncParentTh();
    }

    override willUpdate(changed: Map<string, unknown>): void {
        // Affecter `order` (même à la même valeur) répond à la demande en attente.
        if (changed.has('order') && this._pendingOrder) this.pending = false;
    }

    override updated(changed: Map<string, unknown>): void {
        if (changed.has('order')) this._syncParentTh();
        if (changed.has('pending')) {
            this.toggleState('pending', this.pending);
            // `false` explicite : pas d'annonce pour un `pending` posé dès le montage.
            if (this.pending && changed.get('pending') === false) {
                announceA11y(this.localize.term('tableSortPending'));
            }
        }
        // Demande encore en cours alors que pending est levé : ni confirm() ni reject() ne sont
        // passés, c'est l'application qui a répondu par les propriétés.
        if (this._pendingOrder && !this.pending) {
            const requested = this._pendingOrder;
            this._pendingOrder = null;
            announceA11y(
                this.order === requested
                    ? this.localize.term('tableSortApplied', this._getColumnLabel(), requested)
                    : this.localize.term('tableSortFailed', this._getColumnLabel()),
            );
        }
    }

    /** Applique le pending order et avance le cycle. Sans effet si pending est false. */
    confirm(): void {
        if (!this._pendingOrder) return;
        const newOrder = this._pendingOrder;
        this._pendingOrder = null;
        this.pending = false;
        this.order = newOrder;
        announceA11y(this.localize.term('tableSortApplied', this._getColumnLabel(), newOrder));
    }

    /**
     * Annule la demande en attente, sans annonce, puis remet le tri à "none" et annonce le reset
     * aux lecteurs d'écran. Sans effet sur l'ordre si déjà "none".
     */
    reset(): void {
        if (this._pendingOrder) {
            this._pendingOrder = null;
            this.pending = false;
        }
        if (this.order === 'none') return;
        this.order = 'none';
        announceA11y(this.localize.term('tableSortApplied', this._getColumnLabel(), 'none'));
    }

    /**
     * Annule le pending order. Sans effet si pending est false.
     * @param reason Message annoncé tel quel aux lecteurs d'écran (non traduit : à localiser par
     * l'application). Par défaut : le terme `sortFailed`.
     */
    reject(reason?: string): void {
        if (!this._pendingOrder) return;
        this._pendingOrder = null;
        this.pending = false;
        announceA11y(reason ?? this.localize.term('tableSortFailed', this._getColumnLabel()));
    }

    private _syncParentTh(): void {
        const th = this.closest('th');
        if (!th) {
            warn(
                'ar-table-sort',
                'ar-table-sort doit être placé dans un <th> — aria-sort ne sera pas posé.',
            );
            return;
        }
        const ariaSort = ({ none: 'none', asc: 'ascending', desc: 'descending' } as const)[
            this.order
        ];
        th.setAttribute('aria-sort', ariaSort);
        if (!th.hasAttribute('scope')) th.setAttribute('scope', 'col');
    }

    private _getColumnLabel(): string {
        const slot = this.shadowRoot?.querySelector<HTMLSlotElement>('slot:not([name])');
        if (!slot) return '';
        return slot
            .assignedNodes({ flatten: true })
            .map((n) => n.textContent ?? '')
            .join('')
            .trim();
    }

    private _handleClick(): void {
        if (this.pending) {
            announceA11y(this.localize.term('tableSortInProgress'));
            return;
        }
        const requestedOrder = nextOrder(this.order);
        this._pendingOrder = requestedOrder;
        this.pending = true;
        emitEvent<Omit<ArTableSortChangeDetail, 'id'>>(this, 'ar-table-sort-change', {
            detail: {
                type: this.type,
                currentOrder: this.order,
                requestedOrder,
                columnLabel: this._getColumnLabel(),
            },
        });
    }

    private _getActionLabel(): string {
        if (this.pending) return this.localize.term('tableSortPending');
        if (this.order === 'none') return this.localize.term('tableSortAscending', this.type);
        if (this.order === 'asc') return this.localize.term('tableSortDescending', this.type);
        return this.localize.term('tableSortReset', this.type);
    }

    override render() {
        const label = this._getActionLabel();
        return html`
            <button
                part="sort-button action-button"
                type="button"
                aria-disabled=${this.pending ? 'true' : nothing}
                @click=${this._handleClick}
                id=${this._buttonId}
            >
                <slot></slot>
                <span part="indicator" aria-hidden="true"></span>
            </button>
            <ariane-internal-tooltip trigger-id=${this._buttonId}>${label}</ariane-internal-tooltip>
        `;
    }
}
