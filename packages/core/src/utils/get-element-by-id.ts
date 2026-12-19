/**
 * Cherche l'élément d'`id` donné dans la même racine que `host` (le document, ou le shadow root qui
 * le contient), comme le fait `<label for>` : un `id` ne traverse pas la frontière d'un shadow DOM.
 * Renvoie `null` si `host` est détaché ou si l'élément est introuvable.
 */
export function getElementByIdInRoot(host: Node, id: string): HTMLElement | null {
    const root = host.getRootNode() as Document | ShadowRoot;
    return typeof root.getElementById === 'function' ? root.getElementById(id) : null;
}
