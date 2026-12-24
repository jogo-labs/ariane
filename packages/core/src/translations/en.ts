import { registerTranslation } from '@shoelace-style/localize';
import type { FullTranslation } from '../types/translation.js';

const translation: FullTranslation = {
    $code: 'en',
    $name: 'English',
    $dir: 'ltr',

    // ── ar-table-sort ────────────────────────────────────────────────────
    tableSortAscending: (type) =>
        ({
            alpha: 'Sort A to Z',
            numeric: 'Sort in ascending order',
            date: 'Sort oldest to newest',
        })[type],
    tableSortDescending: (type) =>
        ({
            alpha: 'Sort Z to A',
            numeric: 'Sort in descending order',
            date: 'Sort newest to oldest',
        })[type],
    tableSortReset: (type) =>
        ({
            alpha: 'Remove alphabetical sort',
            numeric: 'Remove numeric sort',
            date: 'Remove chronological sort',
        })[type],
    tableSortPending: 'Sorting…',
    tableSortInProgress: 'Sorting in progress, please wait.',
    tableSortApplied: (columnLabel, order) => {
        const suffix =
            order === 'none'
                ? 'sort removed'
                : order === 'asc'
                  ? 'ascending sort applied'
                  : 'descending sort applied';
        return `${columnLabel}: ${suffix}`;
    },
    tableSortFailed: (columnLabel) => `${columnLabel}: sort failed.`,

    // ── ar-datepicker ────────────────────────────────────────────────────
    datepickerPending: 'Loading…',
    datepickerToday: 'Today',
    datepickerClose: 'Close',
    datepickerCloseCalendar: 'Close calendar',
    datepickerOpenCalendar: 'Open calendar',
    datepickerSelectDate: 'Select a date',
    datepickerPreviousYear: 'Previous year',
    datepickerPreviousMonth: 'Previous month',
    datepickerNextMonth: 'Next month',
    datepickerNextYear: 'Next year',
    datepickerDaySelected: (formattedDate) => `${formattedDate}, selected`,
    datepickerExpectedFormat: (example) => `Example: ${example}`,
    datepickerAvailableDates: (range) => `Available dates: ${range}`,
    datepickerDateRangeBetween: (from, to) => `between ${from} and ${to}`,
    datepickerDateRangeFrom: (from) => `from ${from}`,
    datepickerDateRangeUntil: (to) => `until ${to}`,
    datepickerFormatOrdinalDate: (_date, _monthYearText, fullDateText) => fullDateText,

    // ── ar-pagination ────────────────────────────────────────────────────
    paginationPreviousPage: (page, total) => `Previous page (page ${page} of ${total})`,
    paginationNextPage: (page, total) => `Next page (page ${page} of ${total})`,
    paginationPageStatus: (page, total) => `Page ${page} of ${total}`,
    paginationCompactPageStatus: (current, total) => `Page ${current} / ${total}`,
    paginationGoToPage: 'Go to page',
    paginationPending: 'Loading…',
    paginationLandmark: (page, total) => `Pagination, page ${page} of ${total}`,

    // ── ar-stepper ───────────────────────────────────────────────────────
    stepperNavLabel: 'Form steps',
    stepperPending: 'Loading…',
    stepperStepLabel: (order, isSubstep) => `${isSubstep ? 'sub-' : ''}step ${order}:`,
    stepperCurrentStepStatus: (current, total) => `Step ${current} / ${total} (in progress)`,

    // ── ar-breadcrumb ────────────────────────────────────────────────────
    breadcrumbNavLabel: 'You are here',
    breadcrumbShow: 'Show breadcrumb',

    // ── ar-charcounter ───────────────────────────────────────────────────
    charcounterRemaining: (count) =>
        new Intl.PluralRules('en').select(count) === 'one'
            ? 'character remaining'
            : 'characters remaining',
    charcounterExcess: (count) =>
        `Limit exceeded by ${count} ${new Intl.PluralRules('en').select(count) === 'one' ? 'character' : 'characters'}`,

    // ── ar-spinner ───────────────────────────────────────────────────────
    spinnerLoading: 'Content is loading',
    spinnerLoadingDone: 'Loading complete',

    // ── ar-dialog ────────────────────────────────────────────────────────
    dialogClose: 'Close dialog',
    dialogClosingBlocked: 'Closing blocked.',
    dialogPending: 'Processing…',
    dialogDefaultLabel: 'Dialog',

    // ── ar-alert ─────────────────────────────────────────────────────────
    alertClose: 'Close alert',

    // ── Form validation ──────────────────────────────────────────────────
    validationValueMissing: 'Please fill out this field.',
    datepickerValidationRangeUnderflow: (min) => `Date must be ${min} or later.`,
    datepickerValidationRangeOverflow: (max) => `Date must be ${max} or earlier.`,
    datepickerValidationBadInput: (example) => `Date not recognized. Example: ${example}.`,
    datepickerValidationStepMismatch: 'This date is not available.',
};

registerTranslation(translation);

export default translation;
