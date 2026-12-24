import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaQueryController } from './media-query.controller.js';

type Listener = (event: { matches: boolean }) => void;

const stubMatchMedia = (initial: boolean) => {
    const listeners = new Set<Listener>();
    const list = {
        matches: initial,
        addEventListener: (_: string, l: Listener) => listeners.add(l),
        removeEventListener: (_: string, l: Listener) => listeners.delete(l),
    };
    const matchMedia = vi.fn(() => list);
    vi.stubGlobal('window', { matchMedia });
    return {
        matchMedia,
        listeners,
        fire: (matches: boolean) => {
            list.matches = matches;
            listeners.forEach((l) => l({ matches }));
        },
    };
};

const host = () => ({ addController: vi.fn() }) as never;

describe('MediaQueryController', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('évalue à la connexion, suit les changements et se désabonne', () => {
        const mm = stubMatchMedia(true);
        const onChange = vi.fn();
        const c = new MediaQueryController(host(), () => '(min-width: 10px)', onChange);
        c.hostConnected();
        expect(c.matches).toBe(true);
        mm.fire(false);
        expect(c.matches).toBe(false);
        expect(onChange).toHaveBeenLastCalledWith(false);
        c.hostDisconnected();
        expect(mm.listeners.size).toBe(0);
    });

    it('réutilise la requête inchangée et se réabonne quand elle change', () => {
        const mm = stubMatchMedia(true);
        let width = 10;
        const c = new MediaQueryController(
            host(),
            () => `(min-width: ${width}px)`,
            () => {},
        );
        c.hostConnected();
        c.refresh();
        expect(mm.matchMedia).toHaveBeenCalledTimes(1);
        width = 20;
        c.refresh();
        expect(mm.matchMedia).toHaveBeenCalledTimes(2);
        expect(mm.listeners.size).toBe(1);
    });

    it('ne fait rien tant que le composant est déconnecté', () => {
        const mm = stubMatchMedia(true);
        const c = new MediaQueryController(host(), () => 'q', vi.fn());
        c.refresh();
        expect(mm.matchMedia).not.toHaveBeenCalled();
    });

    it('vaut fallback sans matchMedia (rendu serveur)', () => {
        vi.stubGlobal('window', {});
        const c = new MediaQueryController(host(), () => 'q', vi.fn(), true);
        c.hostConnected();
        expect(c.matches).toBe(true);
    });
});
