// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('ar-breadcrumb sans DOM (Node)', () => {
    it("s'importe sans window ni document", async () => {
        expect(typeof window).toBe('undefined');

        await expect(import('./breadcrumb.js')).resolves.toHaveProperty('ArBreadcrumb');
    });

    it("expose desktop-from sans accéder à window.matchMedia à l'import", async () => {
        const { ArBreadcrumb } = await import('./breadcrumb.js');

        expect(ArBreadcrumb.elementProperties.has('desktopFrom')).toBe(true);
    });
});
