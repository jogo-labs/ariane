import { describe, expect, it } from 'vitest';
import fr from './fr.js';
import en from './en.js';

describe('traductions', () => {
    it('fr a $code, $name, $dir renseignés', () => {
        expect(fr.$code).toBe('fr');
        expect(fr.$name).toBe('Français');
        expect(fr.$dir).toBe('ltr');
    });

    it('en a $code, $name, $dir renseignés', () => {
        expect(en.$code).toBe('en');
        expect(en.$name).toBe('English');
        expect(en.$dir).toBe('ltr');
    });

    it('fr et en implémentent les mêmes termes', () => {
        const termsOf = (t: Record<string, unknown>) =>
            Object.keys(t)
                .filter((k) => !k.startsWith('$'))
                .sort();
        expect(termsOf(fr)).toEqual(termsOf(en));
    });

    it('fr.tableSortApplied interpole columnLabel et order', () => {
        expect(fr.tableSortApplied('Prix', 'asc')).toBe('Prix : tri croissant appliqué');
        expect(fr.tableSortApplied('Prix', 'none')).toBe('Prix : tri supprimé');
    });

    it('en.tableSortApplied interpole columnLabel et order', () => {
        expect(en.tableSortApplied('Price', 'desc')).toBe('Price: descending sort applied');
    });

    it('fr.tableSortFailed interpole columnLabel', () => {
        expect(fr.tableSortFailed('Prix')).toBe('Prix : échec du tri.');
    });

    it('fr.tableSortInProgress est un terme statique', () => {
        expect(fr.tableSortInProgress).toBe('Tri en cours, veuillez patienter.');
    });

    it('fr.datepickerDaySelected interpole la date formatée', () => {
        expect(fr.datepickerDaySelected('12 juin 2026')).toBe('12 juin 2026, sélectionné');
    });

    it('en.datepickerDaySelected interpole la date formatée', () => {
        expect(en.datepickerDaySelected('June 12, 2026')).toBe('June 12, 2026, selected');
    });

    it('fr expose les libellés de navigation du calendrier', () => {
        expect(fr.datepickerOpenCalendar).toBe('Ouvrir le calendrier');
        expect(fr.datepickerSelectDate).toBe('Sélectionner une date');
        expect(fr.datepickerPreviousYear).toBe('Année précédente');
        expect(fr.datepickerPreviousMonth).toBe('Mois précédent');
        expect(fr.datepickerNextMonth).toBe('Mois suivant');
        expect(fr.datepickerNextYear).toBe('Année suivante');
    });

    it('fr.datepickerClose est traduit', () => {
        expect(fr.datepickerClose).toBe('Fermer');
    });

    it('en.datepickerClose est traduit', () => {
        expect(en.datepickerClose).toBe('Close');
    });

    it('fr.datepickerCloseCalendar est traduit', () => {
        expect(fr.datepickerCloseCalendar).toBe('Fermer le calendrier');
    });

    it('en.datepickerCloseCalendar est traduit', () => {
        expect(en.datepickerCloseCalendar).toBe('Close calendar');
    });

    it("fr.datepickerExpectedFormat donne l'exemple seul, sans jetons techniques", () => {
        expect(fr.datepickerExpectedFormat('31/12/2026')).toBe('Exemple : 31/12/2026');
    });

    it("en.datepickerExpectedFormat donne l'exemple seul, sans jetons techniques", () => {
        expect(en.datepickerExpectedFormat('12/31/2026')).toBe('Example: 12/31/2026');
    });

    it('fr.datepickerAvailableDates interpole la plage', () => {
        expect(
            fr.datepickerAvailableDates('entre le 1er janvier 2026 et le 31 décembre 2026'),
        ).toBe('Dates disponibles : entre le 1er janvier 2026 et le 31 décembre 2026');
    });

    it('fr.datepickerDateRangeBetween/From/Until interpolent les bornes', () => {
        expect(fr.datepickerDateRangeBetween('1er janvier 2026', '31 décembre 2026')).toBe(
            'entre le 1er janvier 2026 et le 31 décembre 2026',
        );
        expect(fr.datepickerDateRangeFrom('1er janvier 2026')).toBe('à partir du 1er janvier 2026');
        expect(fr.datepickerDateRangeUntil('31 décembre 2026')).toBe("jusqu'au 31 décembre 2026");
    });

    it('en.datepickerDateRangeBetween/From/Until interpolent les bornes', () => {
        expect(en.datepickerDateRangeBetween('January 1, 2026', 'December 31, 2026')).toBe(
            'between January 1, 2026 and December 31, 2026',
        );
        expect(en.datepickerDateRangeFrom('January 1, 2026')).toBe('from January 1, 2026');
        expect(en.datepickerDateRangeUntil('December 31, 2026')).toBe('until December 31, 2026');
    });

    it('fr.datepickerFormatOrdinalDate ajoute "1er" uniquement le 1er du mois', () => {
        const firstOfMonth = new Date(2026, 0, 1);
        const otherDay = new Date(2026, 0, 15);
        expect(fr.datepickerFormatOrdinalDate(firstOfMonth, 'janvier 2026', '1 janvier 2026')).toBe(
            '1er janvier 2026',
        );
        expect(fr.datepickerFormatOrdinalDate(otherDay, 'janvier 2026', '15 janvier 2026')).toBe(
            '15 janvier 2026',
        );
    });

    it("en.datepickerFormatOrdinalDate ne marque jamais l'ordinal (comportement inchangé)", () => {
        const firstOfMonth = new Date(2026, 0, 1);
        expect(
            en.datepickerFormatOrdinalDate(firstOfMonth, 'January 2026', 'January 1, 2026'),
        ).toBe('January 1, 2026');
    });

    it('fr expose les termes de pagination', () => {
        expect(fr.paginationPreviousPage(2, 5)).toBe('Page précédente (page 2 sur 5)');
        expect(fr.paginationNextPage(3, 5)).toBe('Page suivante (page 3 sur 5)');
        expect(fr.paginationPageStatus(4, 5)).toBe('Page 4 sur 5');
        expect(fr.paginationCompactPageStatus(4, 5)).toBe('Page 4 / 5');
        expect(fr.paginationGoToPage).toBe('Aller à la page');
    });

    it('en expose les termes de pagination', () => {
        expect(en.paginationPreviousPage(2, 5)).toBe('Previous page (page 2 of 5)');
        expect(en.paginationNextPage(3, 5)).toBe('Next page (page 3 of 5)');
        expect(en.paginationPageStatus(4, 5)).toBe('Page 4 of 5');
        expect(en.paginationCompactPageStatus(4, 5)).toBe('Page 4 / 5');
        expect(en.paginationGoToPage).toBe('Go to page');
    });

    it('fr/en exposent paginationLandmark', () => {
        expect(fr.paginationLandmark(4, 5)).toBe('Pagination, page 4 sur 5');
        expect(en.paginationLandmark(4, 5)).toBe('Pagination, page 4 of 5');
    });

    it('fr/en exposent stepperNavLabel', () => {
        expect(fr.stepperNavLabel).toBe('Étapes du formulaire');
        expect(en.stepperNavLabel).toBe('Form steps');
    });

    it('fr/en exposent stepLabel', () => {
        expect(fr.stepperStepLabel(1, false)).toBe('étape 1\u00a0:');
        expect(fr.stepperStepLabel(1, true)).toBe('sous-étape 1\u00a0:');
        expect(en.stepperStepLabel(1, false)).toBe('step 1:');
        expect(en.stepperStepLabel(1, true)).toBe('sub-step 1:');
    });

    it('fr/en exposent currentStepStatus', () => {
        expect(fr.stepperCurrentStepStatus(2, 5)).toBe('Étape 2 / 5 (en cours)');
        expect(en.stepperCurrentStepStatus(2, 5)).toBe('Step 2 / 5 (in progress)');
    });

    it('fr/en exposent les termes de breadcrumb', () => {
        expect(fr.breadcrumbNavLabel).toBe('Vous êtes ici');
        expect(fr.breadcrumbShow).toBe("Afficher le fil d'ariane");
        expect(en.breadcrumbNavLabel).toBe('You are here');
        expect(en.breadcrumbShow).toBe('Show breadcrumb');
    });

    it('fr.charcounterRemaining/charcounterExcess sont corrects', () => {
        // Catégories CLDR : 0 et 1 sont « one » en français, pas en anglais
        expect(fr.charcounterRemaining(0)).toBe('caractère restant');
        expect(fr.charcounterRemaining(1)).toBe('caractère restant');
        expect(fr.charcounterRemaining(5)).toBe('caractères restants');
        expect(fr.charcounterExcess(1)).toBe('Limite dépassée de 1 caractère');
        expect(fr.charcounterExcess(3)).toBe('Limite dépassée de 3 caractères');
    });

    it('en.charcounterRemaining/charcounterExcess sont corrects', () => {
        expect(en.charcounterRemaining(0)).toBe('characters remaining');
        expect(en.charcounterRemaining(1)).toBe('character remaining');
        expect(en.charcounterExcess(1)).toBe('Limit exceeded by 1 character');
        expect(en.charcounterExcess(3)).toBe('Limit exceeded by 3 characters');
    });

    it('fr/en exposent loading/loadingDone', () => {
        expect(fr.spinnerLoading).toBe('Contenu en cours de chargement');
        expect(fr.spinnerLoadingDone).toBe('Chargement terminé');
        expect(en.spinnerLoading).toBe('Content is loading');
        expect(en.spinnerLoadingDone).toBe('Loading complete');
    });

    it('fr/en exposent les termes de dialog', () => {
        expect(fr.dialogClose).toBe('Fermer la boîte de dialogue');
        expect(fr.dialogClosingBlocked).toBe('Fermeture bloquée.');
        expect(fr.dialogDefaultLabel).toBe('Dialogue');
        expect(en.dialogClose).toBe('Close dialog');
        expect(en.dialogClosingBlocked).toBe('Closing blocked.');
        expect(en.dialogDefaultLabel).toBe('Dialog');
    });

    it('fr/en exposent alertClose', () => {
        expect(fr.alertClose).toBe("Fermer l'alerte");
        expect(en.alertClose).toBe('Close alert');
    });

    it('fr et en fournissent validationValueMissing', () => {
        expect(fr.validationValueMissing).toBe('Veuillez renseigner ce champ.');
        expect(en.validationValueMissing).toBe('Please fill out this field.');
    });
});
