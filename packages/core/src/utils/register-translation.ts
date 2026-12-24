import '../translations/built-in.js';
import { registerTranslation as register } from '@shoelace-style/localize';
import en from '../translations/en.js';
import type { Translation } from '../types/translation.js';

/**
 * Enregistre une ou plusieurs traductions. Importer ce module enregistre d'abord les traductions
 * intégrées, l'anglais en premier : il est donc toujours la langue de repli, complète, quel que
 * soit l'ordre dans lequel l'application enregistre les siennes. Le français est enregistré aussi,
 * pour qu'une surcharge de `fr` ou de `en` ne soit pas écrasée par les composants chargés ensuite.
 * Enregistrer un code déjà connu (`fr`, `en`) fusionne ses termes par-dessus les termes existants :
 * une surcharge partielle suffit (le module de chaque traduction n'est évalué qu'une fois).
 */
export function registerTranslation(...translations: Translation[]): void {
    register(...translations);
    // La bibliothèque garde pour repli l'objet du premier enregistrement (l'anglais intégré) et fusionne
    // une surcharge de `en` dans un nouvel objet que ce repli ignore : on applique aussi la surcharge
    // sur l'objet intégré, pour que les langues non fournies la voient.
    for (const t of translations) if (t.$code.toLowerCase() === 'en') Object.assign(en, t);
}
