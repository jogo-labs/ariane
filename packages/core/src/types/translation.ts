import type { Translation as BaseTranslation } from '@shoelace-style/localize';
import type { TableSortType, TableSortOrder } from '../components/table-sort/table-sort.js';

/**
 * Contrat strict de traduction d'Ariane — étend le type de base de @shoelace-style/localize.
 * Un seul type plat regroupant les termes de tous les composants traduits (pas d'augmentation
 * par composant), à l'image du modèle Shoelace/WebAwesome. Groupé par composant en commentaire
 * ci-dessous (et dans src/translations/{fr,en}.ts) — si des termes finissent par être partagés
 * entre plusieurs composants, les regrouper sous un commentaire dédié plutôt que de les dupliquer.
 *
 * Exigeant : tout terme ajouté dans une version ultérieure devient une erreur de compilation
 * pour qui type sa traduction avec `FullTranslation`. À choisir pour que le compilateur
 * garantisse une traduction complète ; sinon utiliser `Translation`, qui tolère les termes absents
 * (le terme manquant se replie sur la langue de base, puis sur l'anglais intégré).
 */
export interface FullTranslation extends BaseTranslation {
    // ar-table-sort
    tableSortAscending: (type: TableSortType) => string;
    tableSortDescending: (type: TableSortType) => string;
    tableSortReset: (type: TableSortType) => string;
    tableSortPending: string;
    tableSortInProgress: string;
    tableSortApplied: (columnLabel: string, order: TableSortOrder) => string;
    tableSortFailed: (columnLabel: string) => string;

    // ar-datepicker
    datepickerPending: string;
    datepickerToday: string;
    datepickerClose: string;
    datepickerCloseCalendar: string;
    datepickerOpenCalendar: string;
    datepickerSelectDate: string;
    datepickerPreviousYear: string;
    datepickerPreviousMonth: string;
    datepickerNextMonth: string;
    datepickerNextYear: string;
    datepickerDaySelected: (formattedDate: string) => string;
    datepickerExpectedFormat: (example: string) => string;
    datepickerAvailableDates: (range: string) => string;
    datepickerDateRangeBetween: (from: string, to: string) => string;
    datepickerDateRangeFrom: (from: string) => string;
    datepickerDateRangeUntil: (to: string) => string;
    /** `monthYearText`/`fullDateText` sont déjà formatés via Intl (locale-aware) — le terme
     *  décide seulement s'il faut un marqueur ordinal (ex. « 1er » en français). */
    datepickerFormatOrdinalDate: (
        date: Date,
        monthYearText: string,
        fullDateText: string,
    ) => string;

    // ar-pagination
    paginationPreviousPage: (page: number, total: number) => string;
    paginationNextPage: (page: number, total: number) => string;
    paginationPageStatus: (page: number, total: number) => string;
    paginationCompactPageStatus: (current: number, total: number) => string;
    paginationGoToPage: string;
    paginationPending: string;
    paginationLandmark: (page: number, total: number) => string;

    // ar-stepper
    stepperNavLabel: string;
    stepperPending: string;
    stepperStepLabel: (order: number, isSubstep: boolean) => string;
    stepperCurrentStepStatus: (current: number, total: number) => string;

    // ar-breadcrumb
    breadcrumbNavLabel: string;
    breadcrumbShow: string;

    // ar-charcounter
    /** Unité affichée après le nombre de caractères restants : à accorder selon `count`
     *  (`Intl.PluralRules` donne les catégories de la langue). */
    charcounterRemaining: (count: number) => string;
    charcounterExcess: (count: number) => string;

    // ar-spinner
    spinnerLoading: string;
    spinnerLoadingDone: string;

    // ar-dialog
    dialogClose: string;
    dialogClosingBlocked: string;
    dialogPending: string;
    dialogDefaultLabel: string;

    // ar-alert
    alertClose: string;
    // Validation des formulaires — messages de validité native (`validationMessage`, bulle du
    // navigateur), pas le contenu du slot `error`. Nom = `validation` + drapeau de ValidityState
    // avec majuscule initiale, seulement si le texte vaut pour tout champ (`validationValueMissing`).
    // Un message propre à un composant porte son nom (`datepickerValidationRangeUnderflow`…) : un
    // autre composant ajoute les siens sans entrer en conflit.
    validationValueMissing: string;
    datepickerValidationRangeUnderflow: (min: string) => string;
    datepickerValidationRangeOverflow: (max: string) => string;
    datepickerValidationBadInput: (example: string) => string;
    datepickerValidationStepMismatch: string;
}

/**
 * Traduction fournie à `registerTranslation` : `$code`, `$name` et `$dir` obligatoires, tous les
 * termes optionnels. Un terme absent se replie sur la langue de base (`en` pour `en-GB`), puis sur
 * la traduction anglaise intégrée. Enregistrer une traduction d'un code déjà connu (`fr`, `en`)
 * fusionne ses termes par-dessus ceux déjà enregistrés : une surcharge partielle suffit. Pour
 * obtenir une vérification d'exhaustivité du compilateur, typer avec `FullTranslation`. Lire un
 * terme d'un objet `Translation` donne `string | undefined` : utiliser `FullTranslation` pour des
 * termes toujours présents.
 */
export type Translation = Pick<BaseTranslation, '$code' | '$name' | '$dir'> &
    Partial<Omit<FullTranslation, keyof BaseTranslation>>;
