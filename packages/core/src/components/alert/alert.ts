import { type TemplateResult, html, nothing } from 'lit';
import { property, state } from 'lit/decorators.js';
import styles from './alert.styles.js';
import { prefersReducedMotion } from '../../utils/media.js';
import { warn } from '../../utils/warn.js';
import { LocalizeController } from '../../controllers/localize.controller.js';
import { ArianeElement } from '../../base/ariane-element.js';
import { emitEvent } from '../../utils/emit-event.js';
import { getElementByIdInRoot } from '../../utils/get-element-by-id.js';

/** Objet de configuration d'un webcomposant ArAlert */
export class ArAlertConfig {
    /** Permet de spécifier le type d'alerte */
    variant: ArAlertVariant = ArAlert.DEFAULT_VARIANT;
    /** Permet d'afficher la croix de fermeture. La valeur attendue est l'ID de l'élément à focus après fermeture */
    nextFocus?: string;
    /** Désactive la notification aux lecteurs d'écran lors de l'apparition de l'alerte */
    withoutNotification: boolean = ArAlert.DEFAULT_NOTIFICATION;
}

/** Valeurs possibles pour la propriété variant de ArAlert */
export type ArAlertVariant = 'success' | 'warning' | 'error' | 'info';

/**
 * @summary Affiche un message important intégré au contenu environnant. À utiliser pour des confirmations, avertissements, erreurs, ou toute information que l'utilisateur ne doit pas manquer.
 * @display demo
 * @localized
 *
 * @slot              - Contenu de l'alerte (texte, titre, liens…).
 * @slot icon         - Icône de l'alerte. Remplace l'icône par défaut si fourni.
 * @slot close-icon   - Icône du bouton de fermeture. Remplace le SVG "×" par défaut.
 *
 * @csspart icon      - Le conteneur de l'icône de variant.
 * @csspart icon-svg  - Le SVG de l'icône de variant par défaut (absent si le slot `icon` est utilisé).
 * @csspart body      - Le conteneur du titre et du contenu.
 * @csspart close-button - Le bouton de fermeture (présent uniquement si `next-focus` est défini).
 * @csspart action-button - Porté par `close-button` : bouton qui déclenche une action ponctuelle.
 *
 * @cssprop --ar-alert-bg - Fond de l'alerte.
 * @cssprop --ar-alert-border - Bordure de l'alerte.
 * @cssprop --ar-alert-icon - Couleur de l'icône de variant.
 * @cssprop --ar-alert-color - Couleur du texte de l'alerte.
 * @cssprop --ar-alert-close-size - Taille (width/height) du bouton de fermeture.
 * @cssprop --ar-alert-close-transition-duration - Durée de la transition (opacity/background-color) du bouton de fermeture au survol/focus.
 * @cssprop --ar-alert-hide-transition-duration - Durée de la transition de sortie (opacity/transform) à la fermeture.
 *
 * @cssState hiding - L'alerte est en cours de fermeture (animation de sortie).
 *
 * @event {CustomEvent<{ id: string | undefined }>} ar-alert-close - Émis au clic sur le bouton de fermeture, avant la fermeture. Annuler l'événement garde l'alerte visible. @cancelable
 * @event {CustomEvent<{ id: string | undefined }>} ar-alert-closed - Émis une fois l'alerte masquée (fin de transition). L'alerte reste dans le DOM avec l'attribut `hidden` : à l'application de la retirer ou de la réafficher.
 *
 * @tagname ar-alert
 */
export class ArAlert extends ArianeElement {
    static override styles = [styles];

    // @ignore
    static readonly DEFAULT_VARIANT: ArAlertVariant = 'info';
    // @ignore
    static readonly DEFAULT_NOTIFICATION = false;

    private readonly localize = new LocalizeController(this);

    /**
     * ID de l'élément à focus après la fermeture de l'alerte.
     * Quand défini, affiche le bouton de fermeture : une fermeture exige une destination de focus,
     * sinon le focus serait perdu avec le bouton. Au clic, `ar-alert-close` (annulable) est émis, puis
     * l'alerte est masquée (attribut `hidden`) sans être retirée du DOM, et `ar-alert-closed` est émis.
     */
    @property({ reflect: true, type: String, attribute: 'next-focus' })
    nextFocus?: string;

    /**
     * Désactive la notification ARIA lors de l'apparition de l'alerte.
     * Par défaut, les lecteurs d'écran sont notifiés via `role="alert"` ou `role="status"`.
     */
    @property({ reflect: true, type: Boolean, attribute: 'without-notification' })
    withoutNotification = false;

    /**
     * Type d'alerte. Détermine la couleur et l'icône affichées.
     */
    @property({ reflect: true, type: String })
    variant: ArAlertVariant | (string & {}) = 'info';

    /**
     * Indique si l'alerte est en cours de fermeture (animation de sortie).
     * Passé à `true` au clic sur le bouton close, déclenche la transition CSS.
     * État interne — pas un attribut public, observable en CSS via :state(hiding).
     */
    @state() private hiding: boolean = false;

    constructor() {
        super();
        // Lance la suppression du DOM à la fin de l'animation de fermeture
        this.addEventListener('transitionend', this._finishHide);
    }

    override connectedCallback(): void {
        super.connectedCallback();
        // Le rôle doit exister dès l'insertion : une alerte ajoutée dynamiquement est annoncée
        // d'après le rôle présent à ce moment-là, pas après le premier rendu.
        this._updateRole();
    }

    override updated(changed: Map<string, unknown>) {
        if (changed.has('hiding')) {
            this.toggleState('hiding', this.hiding);
        }
        if (changed.has('variant') || changed.has('withoutNotification')) {
            this._updateRole();
        }
        if (
            changed.has('variant') &&
            !(this.variant in ArAlert._ICON_PATHS) &&
            !this.querySelector('[slot="icon"]')
        ) {
            warn(
                'ar-alert',
                `variant="${this.variant}" n'a pas d'icône par défaut, fournissez un contenu via slot="icon".`,
            );
        }
    }

    /**
     * Dernière valeur de `role` écrite par le composant (`null` s'il n'a rien écrit). Sert à
     * reconnaître un `role` posé par l'auteur : s'il est présent et différent de cette valeur, il lui
     * appartient et le composant n'y touche plus.
     */
    private _writtenRole: string | null = null;

    /**
     * Rôle ARIA par défaut, écrit en attribut sur l'hôte : les lecteurs d'écran s'appuient sur
     * l'attribut `role` du DOM, pas sur `ElementInternals.role` (#334). Le composant n'écrit que si
     * l'attribut est absent ou égal à la dernière valeur qu'il a lui-même écrite ; un `role` posé par
     * l'auteur, avant ou après la connexion, n'est jamais modifié.
     */
    private _updateRole(): void {
        const current = this.getAttribute('role');
        if (current !== null && current !== this._writtenRole) return;
        const wanted = this.withoutNotification
            ? null
            : (ArAlert._ROLE_BY_VARIANT[this.variant] ?? 'status');
        if (wanted === null) {
            this.removeAttribute('role');
        } else {
            this.setAttribute('role', wanted);
        }
        this._writtenRole = wanted;
    }

    private static readonly _ROLE_BY_VARIANT: Record<string, 'alert' | 'status'> = {
        error: 'alert',
        warning: 'alert',
        success: 'status',
        info: 'status',
    };

    private static readonly _ICON_PATHS: Record<ArAlertVariant, string> = {
        success: 'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
        warning:
            'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z',
        info: 'm11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z',
        error: 'M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z',
    };

    protected _defaultIcon(): TemplateResult | typeof nothing {
        const path = (ArAlert._ICON_PATHS as Record<string, string>)[this.variant];
        if (path === undefined) return nothing;
        return html` <svg
            aria-hidden="true"
            part="icon-svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
        >
            <path stroke-linecap="round" stroke-linejoin="round" d=${path}></path>
        </svg>`;
    }

    protected _defaultCloseIcon(): TemplateResult {
        return html`<svg
            aria-hidden="true"
            fill="none"
            viewBox="0 0 24 24"
            stroke-width="1.5"
            stroke="currentColor"
        >
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"></path>
        </svg>`;
    }

    override render(): TemplateResult {
        return html` <div part="icon">
                <slot name="icon"> ${this._defaultIcon()} </slot>
            </div>
            <div part="body">
                <slot></slot>
            </div>
            ${
                this.canBeHidden
                    ? html` <button
                          part="close-button action-button"
                          @click=${this._hide}
                          type="button"
                          aria-label=${this.localize.term('alertClose')}
                      >
                          <slot name="close-icon">${this._defaultCloseIcon()}</slot>
                      </button>`
                    : nothing
            }`;
    }

    /** Indique si l'alerte peut être fermée (next-focus défini et non vide) */
    get canBeHidden(): boolean {
        return this.nextFocus != null && this.nextFocus.replaceAll(' ', '') !== '';
    }

    private _shouldAnimate(): boolean {
        // transitionend ne se déclenche pas si duration=0s (défaut headless sans thème).
        // On vérifie la durée calculée pour éviter que la fermeture reste bloquée indéfiniment.
        const d = parseFloat(getComputedStyle(this).transitionDuration) || 0;
        return !prefersReducedMotion() && d > 0;
    }

    private _hide = (): void => {
        if (!this.canBeHidden || this.hiding) return;
        if (emitEvent(this, 'ar-alert-close', { cancelable: true }).defaultPrevented) return;
        // L'application a pu retirer l'alerte dans son gestionnaire : plus rien à animer.
        if (!this.isConnected) return;
        this.hiding = true;
        // Le passage de l'état :state(hiding) par Lit n'est pas synchrone : on attend
        // updateComplete pour qu'il ait pu matcher avant de mesurer la durée de transition.
        void this.updateComplete.then(() => {
            if (!this._shouldAnimate()) {
                this._finishHide();
            }
        });
    };

    /** Masque l'alerte (sans la retirer du DOM) et reporte le focus après la fin de la transition CSS */
    private _finishHide = (): void => {
        if (!this.canBeHidden || !this.hiding) return;
        // Idempotent : le thème anime opacity ET transform, donc `transitionend` se déclenche
        // deux fois (une par propriété) — sans ce reset, le second appel repasserait la garde.
        this.hiding = false;

        this.hidden = true;
        emitEvent(this, 'ar-alert-closed');

        const $focusableElement = getElementByIdInRoot(
            this,
            (this.nextFocus as string).replace('#', ''),
        );
        if (!$focusableElement) {
            warn(
                'ar-alert',
                `L'id "${this.nextFocus}" spécifié via 'next-focus' n'est pas présent dans la page.`,
            );
            return;
        }
        $focusableElement.focus();
    };
}
