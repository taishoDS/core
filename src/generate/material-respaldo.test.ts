// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, expect, it } from 'vitest';
import { compile } from './compile';
import { buildTokensCSS, resolveThemeTokens } from './emit-tokens';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { buildThemeCss } from '../lib/theme/createTheme';
import { materialDeRespaldo } from '../lib/theme/opciones';
import { SIN_LIGHT_DARK } from '../lib/theme/sin-light-dark';
import type { ThemeDef } from '../lib/theme/theme-def';

const config = (tema: Partial<ThemeDef> = {}): TaishoConfig => ({ themes: { demo: { colors: { brand: '#4F46E5' }, ...tema } }, fontFaces: [] });
const tokens = (tema: Partial<ThemeDef> = {}) => {
    const t = deriveThemeVocabulary(config(tema));
    return buildTokensCSS(resolveThemeTokens(t.themeEntries[0], t.userFonts, t.defaultStates, t.userScales));
};
const raiz = (css: string) => css.slice(0, css.indexOf('}'));

describe('respaldo del material: más contraste en oscuro, claro intacto', () => {
    it('el tema lo emite en :root: claro igual que siempre, oscuro 0,03 más claro y anillo en grayAlpha-300', () => {
        const css = raiz(tokens());
        expect(css).toContain('--ts-base-material-bg: light-dark(var(--color-background-100), oklch(0.15 0 0));');
        expect(css).toContain('--ts-base-material-border: light-dark(var(--color-grayAlpha-200), var(--color-grayAlpha-300));');
    });

    it('con tinte conserva croma y tono del background-100 oscuro del tema', () => {
        const css = tokens({ neutral: { tint: { c: 0.02, h: 250 } } });
        const bg = /--color-background-100: light-dark\([^,]+, oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)\)/.exec(css)!;
        const base = /--ts-base-material-bg: light-dark\(var\(--color-background-100\), oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)\)/.exec(css)!;
        expect(Number(base[1])).toBeCloseTo(Number(bg[1]) + 0.03, 4);
        expect([base[2], base[3]]).toEqual([bg[2], bg[3]]);
        expect(Number(bg[2])).toBeGreaterThan(0);
    });

    it('si el background-100 oscuro no es un oklch plano, mezcla con un 3,4 % de blanco', () => {
        for (const raro of ['#101010', 'oklch(0.12 0 0 / 0.9)', undefined]) {
            expect(materialDeRespaldo(raro)[0]).toEqual(['--ts-base-material-bg', 'light-dark(var(--color-background-100), color-mix(in oklab, var(--color-background-100), var(--color-white) 3.4%))']);
        }
    });

    it('las utilidades y los campos caen a ese respaldo, y un material propio del tema sigue ganando', () => {
        const css = compile(config(), [{ file: 'a.html', content: '<div class="ts material-medium"><input class="input"></div>' }], { onDemand: true }).css;
        expect(css).toContain('var(--ts-material-bg, var(--ts-base-material-bg, var(--color-background-100)))');
        expect(css).toContain('var(--ts-material-border, var(--ts-base-material-border, var(--color-grayAlpha-200)))');
        expect(css).not.toContain('var(--ts-material-bg, var(--color-background-100))');
        const propio = tokens({ material: { dark: { bg: 'var(--color-gray-300)' } } });
        expect(propio).toContain('\n.dark {\n  --ts-material-bg: var(--color-gray-300);');
        expect(propio).not.toMatch(/--ts-base-material-bg: [^\n]*gray-300/);
    });

    it('con un archivo de tema anterior (sin --ts-base-material-*), materiales y campos caen a lo de antes: ni transparentes ni sin anillo', () => {
        const html = '<div class="ts material-medium"><input class="input"><label class="checkbox"><input type="checkbox"><span class="checkbox-box"></span></label><label class="radio"><input type="radio"><span class="radio-box"></span></label><div class="select-search"></div></div>';
        const css = compile(config(), [{ file: 'a.html', content: html }], { onDemand: true }).css;
        // Toda lectura de la superficie o del anillo del respaldo lleva su tercer nivel con el valor previo a este cambio.
        const usos = css.match(/var\(--ts-base-material-(?:bg|border)[^;]*/g) ?? [];
        expect(usos.length).toBeGreaterThan(4);
        for (const u of usos) expect(u).toMatch(/^var\(--ts-base-material-(bg, var\(--color-background-100\)\)|border, var\(--color-grayAlpha-200\)\))/);
    });

    it('sin light-dark(): cada modo recibe su brazo, y .scheme-light dentro de .dark vuelve a la superficie clara', () => {
        const css = tokens();
        const bloque = css.slice(css.indexOf(SIN_LIGHT_DARK));
        expect(bloque).toMatch(/:root, \.scheme-light \{[^}]*--ts-base-material-bg: var\(--color-background-100\);[^}]*--ts-base-material-border: var\(--color-grayAlpha-200\);/);
        expect(bloque).toMatch(/\.dark, \.scheme-dark \{[^}]*--ts-base-material-bg: oklch\(0\.15 0 0\);[^}]*--ts-base-material-border: var\(--color-grayAlpha-300\);/);
        // Con light-dark(), el brazo lo decide el color-scheme del elemento: ninguna sección redeclara el token.
        expect(css.slice(0, css.indexOf(SIN_LIGHT_DARK)).match(/--ts-base-material-bg/g)).toHaveLength(1);
    });

    it('createTheme: con neutros propios el respaldo sigue al background-100 nuevo; sin ellos no emite nada', () => {
        expect(buildThemeCss({ colors: { brand: '#22c55e' } }).slice(0, 200)).not.toContain('--ts-base-material');
        const css = buildThemeCss({ colors: { brand: '#22c55e' }, neutral: { dark: { background: { '100': 'oklch(0.2 0.01 250)' } } } as never });
        expect(css).toContain('--ts-base-material-bg:light-dark(var(--color-background-100), oklch(0.23 0.01 250));');
        expect(css).toContain('--ts-base-material-border:');
    });
});
