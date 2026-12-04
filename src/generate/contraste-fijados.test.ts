// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
// Salidas explícitas del contrato de contraste (el contrato de contraste, salidas explícitas): lo que el consumidor fija a mano se respeta en el
// modo normal, se mide, y el par que no llega avisa. Los avisos cuentan para `--strict`.
import { describe, expect, it, vi } from 'vitest';
import { resolveThemeTokens } from './emit-tokens';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { buildRepoConfig } from '../config/pipeline';
import { esAvisoInformativo, warningText } from '../generate-cli/mensajes-avisos';
import { buildThemeCss, clearTheme, createTheme } from '../lib/theme/createTheme';
import type { ThemeDef } from '../lib/theme/theme-def';
import type { WarningData } from './avisos-tipos';

const repo = buildRepoConfig();
const MIO: ThemeDef = { colors: { brand: '#3b82f6', accent: '#f59e0b' } };
const conTema = (def: Partial<ThemeDef>): TaishoConfig => ({ ...repo, themes: { ...repo.themes, mio: { ...MIO, ...def } } });
const avisos = (def: Partial<ThemeDef>): WarningData[] => {
    const t = deriveThemeVocabulary(conTema(def));
    const entry = t.themeEntries.find((e) => e.name === 'mio')!;
    return resolveThemeTokens(entry, t.userFonts, t.defaultStates, t.userScales, undefined, 'off').warnings;
};
const deLaClase = (a: WarningData[], code: 'contrast-pair-override' | 'seed-keep-low-contrast') => a.filter((x) => x.code === code);

describe('contrast-pair-override: valores fijados a mano en el tema', () => {
    it('semantic.subtle de #bbbbbb deja el texto sobre la página bajo 4,5:1 y avisa; uno que llega calla', () => {
        const malo = deLaClase(avisos({ semantic: { subtle: '#bbbbbb' } }), 'contrast-pair-override');
        // En oscuro un gris claro sobre fondos oscuros llega: sólo el modo claro falla, contra la peor superficie (el resaltado fuerte).
        expect(malo.map((a) => a.params)).toMatchObject([
            { theme: 'mio', mode: 'light', key: 'semantic.subtle', value: '#bbbbbb', fg: '--ts-color-subtle', bg: '--ts-color-highlight-strong', target: 4.5 },
        ]);
        expect((malo[0].params as { ratio: number }).ratio).toBeLessThan(4.5);
        expect(deLaClase(avisos({ semantic: { subtle: 'var(--color-gray-700)' } }), 'contrast-pair-override')).toEqual([]);
        expect(deLaClase(avisos({ semantic: { subtle: 'light-dark(oklch(0.3 0 0), oklch(0.85 0 0))' } }), 'contrast-pair-override')).toEqual([]);
    });

    it('el valor se respeta en el modo normal (el motor no lo reemplaza) y el aviso dice cómo resolverlo, en es y en', () => {
        expect(buildThemeCss({ ...MIO, semantic: { subtle: '#bbbbbb' } })).toContain('--ts-color-subtle:#bbbbbb;');
        const [a] = deLaClase(avisos({ semantic: { subtle: '#bbbbbb' } }), 'contrast-pair-override');
        expect(warningText(a, 'es')).toContain('semantic.subtle (#bbbbbb) deja un par fuera del contrato de contraste en el modo claro');
        expect(warningText(a, 'es')).toContain('para que el par llegue a 4,50:1, se escribe otro valor en semantic.subtle.');
        expect(warningText(a, 'en')).toContain('for the pair to reach 4.5:1, write a different value for semantic.subtle.');
        expect(warningText(a, 'en')).not.toContain('literal');
        expect(warningText(a, 'en')).toContain('semantic.subtle (#bbbbbb) leaves a pair outside the contrast contract in light mode');
    });

    it('focusRing se mide a 3:1 contra los tres contenedores, y un aro con alfa se mezcla sobre cada contenedor', () => {
        const bajo = deLaClase(avisos({ focusRing: 'var(--color-gray-200)' }), 'contrast-pair-override');
        expect(bajo.length).toBe(2);
        expect(bajo[0].params).toMatchObject({ key: 'focusRing', target: 3 });
        expect(deLaClase(avisos({ focusRing: 'var(--color-brand-700)' }), 'contrast-pair-override')).toEqual([]);
        // El del tema taisho (gris con alfa) llega.
        expect(deLaClase(avisos({ focusRing: 'light-dark(var(--color-grayAlpha-700), var(--color-grayAlpha-600))' }), 'contrast-pair-override')).toEqual([]);
    });

    it('material.*.border se mide a 3:1 y material.*.bg deja el texto en 4,5:1; los que no se pueden medir (var de otra variable) callan', () => {
        const borde = deLaClase(avisos({ material: { light: { border: 'oklch(0.9 0 0)' } } }), 'contrast-pair-override');
        expect(borde.length).toBeGreaterThan(0);
        expect(borde[0].params).toMatchObject({ key: 'material.light.border', target: 3 });
        expect(deLaClase(avisos({ material: { light: { border: 'oklch(0.5 0 0)' } } }), 'contrast-pair-override')).toEqual([]);
        const fondo = deLaClase(avisos({ material: { light: { bg: 'oklch(0.4 0 0)' } } }), 'contrast-pair-override');
        expect(fondo[0].params).toMatchObject({ key: 'material.light.bg', target: 4.5 });
        expect(deLaClase(avisos({ material: { light: { border: 'var(--ts-algo)' } } }), 'contrast-pair-override')).toEqual([]);
    });

    it('neutral.light con grises que no llegan avisa (el motor elige el gris del contorno midiendo, y si ninguno llega, lo dice)', () => {
        const claros = { gray: { '600': 'oklch(0.9 0 0)', '700': 'oklch(0.9 0 0)', '800': 'oklch(0.9 0 0)', '900': 'oklch(0.9 0 0)', '1000': 'oklch(0.9 0 0)' } };
        const a = deLaClase(avisos({ neutral: { light: claros } }), 'contrast-pair-override');
        expect(a.length).toBeGreaterThan(0);
        expect(a[0].params).toMatchObject({ key: 'neutral.light', mode: 'light' });
        expect(deLaClase(avisos({ neutral: { tint: { c: 0.03, h: 250 } } }), 'contrast-pair-override')).toEqual([]);
    });

    it('cuenta para --strict: no es informativo', () => {
        const [a] = deLaClase(avisos({ semantic: { subtle: '#bbbbbb' } }), 'contrast-pair-override');
        expect(esAvisoInformativo(a)).toBe(false);
    });

    it('un tema locked ignora lo escrito a mano (salvo el foco) y no avisa de lo que no usa', () => {
        expect(deLaClase(avisos({ locked: true, semantic: { subtle: '#bbbbbb' } }), 'contrast-pair-override')).toEqual([]);
    });

    it('createTheme avisa por console.warn en desarrollo, una sola vez aunque se llame dos veces', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        class Hoja { replaceSync() {} }
        vi.stubGlobal('CSSStyleSheet', Hoja);
        vi.stubGlobal('document', { adoptedStyleSheets: [] });
        const def: ThemeDef = { colors: { brand: '#3b82f6' }, semantic: { copy: '#dddddd' } };
        createTheme(def);
        createTheme(def);
        clearTheme();
        vi.unstubAllGlobals();
        expect(warn.mock.calls.filter(([m]) => String(m).includes('semantic.copy (#dddddd)') && String(m).includes('fuera del contrato'))).toHaveLength(1);
        warn.mockRestore();
    });
});

describe("seed-keep-low-contrast: seedFit: 'keep' sobre un color que no llega", () => {
    it('avisa cuando el color exacto no llega al par 1 y dice qué escribir; calla cuando llega', () => {
        const bajo = deLaClase(avisos({ colors: { brand: '#767676', accent: '#f59e0b' }, seedFit: { brand: 'keep' } }), 'seed-keep-low-contrast');
        expect(bajo.map((a) => (a.params as { mode: string }).mode)).toEqual(['light', 'dark']);
        expect(bajo[0].params).toMatchObject({ theme: 'mio', color: 'brand', seed: '#767676' });
        expect((bajo[0].params as { text: number }).text).toBeLessThan(4.5);
        expect(warningText(bajo[0], 'es')).toContain("seedFit: { brand: 'shift' }");
        expect(warningText(bajo[0], 'en')).toContain("seedFit: { brand: 'shift' }");
        expect(deLaClase(avisos({ colors: { brand: '#4F46E5', accent: '#2563EB' }, seedFit: { accent: 'keep' } }), 'seed-keep-low-contrast')).toEqual([]);
        expect(deLaClase(avisos({ colors: { brand: '#767676' }, seedFit: { brand: 'shift' } }), 'seed-keep-low-contrast')).toEqual([]);
        expect(deLaClase(avisos({ colors: { brand: '#767676' } }), 'seed-keep-low-contrast')).toEqual([]);
    });

    it('cuenta para --strict: no es informativo', () => {
        const [a] = deLaClase(avisos({ colors: { brand: '#767676' }, seedFit: { brand: 'keep' } }), 'seed-keep-low-contrast');
        expect(esAvisoInformativo(a)).toBe(false);
    });

    it('con keep el color queda exacto (se respeta); sin elegir, el motor lo adapta y llega', () => {
        const exacto = buildThemeCss({ colors: { brand: '#767676' }, seedFit: { brand: 'keep' } });
        expect(exacto).toMatch(/--color-brand-\d+:light-dark\(oklch\(0\.5[0-9]+ 0\.0000 /);
    });
});
