import { registerTranslation } from '@shoelace-style/localize';
import type { FullTranslation } from '../types/translation.js';

const translation: FullTranslation = {
    $code: 'fr',
    $name: 'Français',
    $dir: 'ltr',

    // ── ar-table-sort ────────────────────────────────────────────────────
    tableSortAscending: (type) =>
        ({
            alpha: 'Trier de A à Z',
            numeric: 'Trier par ordre croissant',
            date: 'Trier du plus ancien au plus récent',
        })[type],
    tableSortDescending: (type) =>
        ({
            alpha: 'Trier de Z à A',
            numeric: 'Trier par ordre décroissant',
            date: 'Trier du plus récent au plus ancien',
        })[type],
    tableSortReset: (type) =>
        ({
            alpha: 'Supprimer le tri alphabétique',
            numeric: 'Supprimer le tri numérique',
            date: 'Supprimer le tri chronologique',
        })[type],
    tableSortPending: 'Tri en cours…',
    tableSortInProgress: 'Tri en cours, veuillez patienter.',
    tableSortApplied: (columnLabel, order) => {
        const suffix =
            order === 'none'
                ? 'tri supprimé'
                : order === 'asc'
                  ? 'tri croissant appliqué'
                  : 'tri décroissant appliqué';
        return `${columnLabel} : ${suffix}`;
    },
    tableSortFailed: (columnLabel) => `${columnLabel} : échec du tri.`,

    // ── ar-datepicker ────────────────────────────────────────────────────
    datepickerPending: 'Chargement en cours…',
    datepickerToday: "Aujourd'hui",
    datepickerClose: 'Fermer',
    datepickerCloseCalendar: 'Fermer le calendrier',
    datepickerOpenCalendar: 'Ouvrir le calendrier',
    datepickerSelectDate: 'Sélectionner une date',
    datepickerPreviousYear: 'Année précédente',
    datepickerPreviousMonth: 'Mois précédent',
    datepickerNextMonth: 'Mois suivant',
    datepickerNextYear: 'Année suivante',
    datepickerDaySelected: (formattedDate) => `${formattedDate}, sélectionné`,
    datepickerExpectedFormat: (example) => `Exemple : ${example}`,
    datepickerAvailableDates: (range) => `Dates disponibles : ${range}`,
    datepickerDateRangeBetween: (from, to) => `entre le ${from} et le ${to}`,
    datepickerDateRangeFrom: (from) => `à partir du ${from}`,
    datepickerDateRangeUntil: (to) => `jusqu'au ${to}`,
    datepickerFormatOrdinalDate: (date, monthYearText, fullDateText) =>
        date.getDate() === 1 ? `1er ${monthYearText}` : fullDateText,

    // ── ar-pagination ────────────────────────────────────────────────────
    paginationPreviousPage: (page, total) => `Page précédente (page ${page} sur ${total})`,
    paginationNextPage: (page, total) => `Page suivante (page ${page} sur ${total})`,
    paginationPageStatus: (page, total) => `Page ${page} sur ${total}`,
    paginationCompactPageStatus: (current, total) => `Page ${current} / ${total}`,
    paginationGoToPage: 'Aller à la page',
    paginationPending: 'Chargement en cours…',
    paginationLandmark: (page, total) => `Pagination, page ${page} sur ${total}`,

    // ── ar-stepper ───────────────────────────────────────────────────────
    stepperNavLabel: 'Étapes du formulaire',
    stepperPending: 'Chargement en cours…',
    stepperStepLabel: (order, isSubstep) => `${isSubstep ? 'sous-' : ''}étape ${order}\u00a0:`,
    stepperCurrentStepStatus: (current, total) => `Étape ${current} / ${total} (en cours)`,

    // ── ar-breadcrumb ────────────────────────────────────────────────────
    breadcrumbNavLabel: 'Vous êtes ici',
    breadcrumbShow: "Afficher le fil d'ariane",

    // ── ar-charcounter ───────────────────────────────────────────────────
    charcounterRemaining: (count) =>
        new Intl.PluralRules('fr').select(count) === 'one'
            ? 'caractère restant'
            : 'caractères restants',
    charcounterExcess: (count) =>
        `Limite dépassée de ${count} ${new Intl.PluralRules('fr').select(count) === 'one' ? 'caractère' : 'caractères'}`,

    // ── ar-spinner ───────────────────────────────────────────────────────
    spinnerLoading: 'Contenu en cours de chargement',
    spinnerLoadingDone: 'Chargement terminé',

    // ── ar-dialog ────────────────────────────────────────────────────────
    dialogClose: 'Fermer la boîte de dialogue',
    dialogClosingBlocked: 'Fermeture bloquée.',
    dialogPending: 'Traitement en cours…',
    dialogDefaultLabel: 'Dialogue',

    // ── ar-alert ─────────────────────────────────────────────────────────
    alertClose: "Fermer l'alerte",

    // ── Validation des formulaires ───────────────────────────────────────
    validationValueMissing: 'Veuillez renseigner ce champ.',
    datepickerValidationRangeUnderflow: (min) => `La date doit être au plus tôt le ${min}.`,
    datepickerValidationRangeOverflow: (max) => `La date doit être au plus tard le ${max}.`,
    datepickerValidationBadInput: (example) => `Date non reconnue. Exemple : ${example}.`,
    datepickerValidationStepMismatch: "Cette date n'est pas disponible.",
};

registerTranslation(translation);

export default translation;
