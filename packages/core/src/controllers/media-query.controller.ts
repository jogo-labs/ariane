import type { ReactiveController, ReactiveControllerHost } from 'lit';

/**
 * Suit une media query pour un composant : abonnement à la connexion, désabonnement à la
 * déconnexion, réabonnement quand la requête change (`refresh()`). `onChange` reçoit le résultat
 * à chaque évaluation. Hors navigateur (pas de `matchMedia`), `matches` vaut `fallback`.
 */
export class MediaQueryController implements ReactiveController {
    private _list: MediaQueryList | undefined;
    private _query: string | undefined;
    private _connected = false;

    /** Résultat courant de la requête. */
    matches: boolean;

    constructor(
        host: ReactiveControllerHost,
        private readonly _getQuery: () => string,
        private readonly _onChange: (matches: boolean) => void,
        private readonly _fallback = false,
    ) {
        this.matches = _fallback;
        host.addController(this);
    }

    hostConnected(): void {
        this._connected = true;
        this.refresh();
    }

    hostDisconnected(): void {
        this._connected = false;
        this._unsubscribe();
    }

    /** Réévalue la requête (à appeler quand elle dépend d'une propriété qui a changé). */
    refresh(): void {
        if (!this._connected) return;
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
            this._apply(this._fallback);
            return;
        }
        const query = this._getQuery();
        if (!this._list || this._query !== query) {
            this._unsubscribe();
            this._query = query;
            this._list = window.matchMedia(query);
            this._list.addEventListener('change', this._handleChange);
        }
        this._apply(this._list.matches);
    }

    private _unsubscribe(): void {
        this._list?.removeEventListener('change', this._handleChange);
        this._list = undefined;
        this._query = undefined;
    }

    private _apply(matches: boolean): void {
        this.matches = matches;
        this._onChange(matches);
    }

    private readonly _handleChange = (event: MediaQueryListEvent): void => {
        this._apply(event.matches);
    };
}
