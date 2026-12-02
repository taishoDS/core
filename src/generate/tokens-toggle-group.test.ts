// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import type { ThemeEntry } from '../config/taisho.types';
import { buildTokensCSS, resolveThemeTokens } from './emit-tokens';
import type { ValorToken } from '../lib/theme/theme-def';

// Los tokens reales de ToggleGroup (`components['toggle-group']`): el tema cambia el relleno y el texto de la opción presionada.
const DEFAULTS = { success: '#16A34A', warning: '#D97706', danger: '#DC2626', info: '#2563EB' };
type Cambios = Record<string, Record<string, ValorToken>>;
const entrada = (components?: Cambios): ThemeEntry =>
    ({ name: 'x', group: 'root', def: { colors: { brand: '#4F46E5' }, ...(components && { components }) } }) as ThemeEntry;
const modelo = (components?: Cambios) => resolveThemeTokens(entrada(components), {}, DEFAULTS, undefined, {});
const avisos = (c: Cambios) => modelo(c).warnings.filter((w) => w.code === 'contrast-pair-override');

describe('ToggleGroup: tokens por tema', () => {
    it('sin cambios no emite nada: el CSS del componente trae el valor de fábrica como respaldo', () => {
        const css = buildTokensCSS(modelo());
        expect(css).not.toContain('--ts-toggle-group-pressed-fill:');
        expect(css).not.toContain('--ts-toggle-group-pressed-text:');
        expect(avisos({})).toEqual([]);
    });

    it('el tema cambia el relleno y el texto; sale sólo lo que cambia', () => {
        const css = buildTokensCSS(modelo({ 'toggle-group': { 'pressed-fill': '#1d4ed8', 'pressed-text': '#ffffff' } }));
        expect(css).toContain('--ts-toggle-group-pressed-fill: #1d4ed8;');
        expect(css).toContain('--ts-toggle-group-pressed-text: #ffffff;');
        expect(avisos({ 'toggle-group': { 'pressed-fill': '#1d4ed8', 'pressed-text': '#ffffff' } })).toEqual([]);
    });

    it('un relleno que no sostiene el texto se mide contra el texto de fábrica y avisa', () => {
        const a = avisos({ 'toggle-group': { 'pressed-fill': '#ffee00' } });
        expect(a.length).toBeGreaterThan(0);
        expect(a[0].params).toMatchObject({ key: 'components.toggle-group', fg: '--ts-toggle-group-pressed-text', bg: '--ts-toggle-group-pressed-fill', target: 4.5 });
    });
});

describe('ToggleGroup: el hover de la opción presionada se mide', () => {
    it('cambiar sólo el relleno mide también el hover (la mezcla de relleno y texto)', () => {
        // #767676 sostiene blanco justo (4,54:1); el hover, 12 % más cerca del texto, queda por debajo.
        const a = avisos({ 'toggle-group': { 'pressed-fill': '#767676', 'pressed-text': '#ffffff' } });
        expect(a.some((w) => w.params.bg === '--ts-toggle-group-pressed-fill-hover')).toBe(true);
        expect(a.some((w) => w.params.bg === '--ts-toggle-group-pressed-fill')).toBe(false);
    });

    it('un relleno con holgura no avisa en el hover', () => {
        expect(avisos({ 'toggle-group': { 'pressed-fill': '#1d4ed8', 'pressed-text': '#ffffff' } })).toEqual([]);
    });

    it('el tema puede fijar el hover a mano, y se mide', () => {
        const a = avisos({ 'toggle-group': { 'pressed-fill-hover': '#eeeeee' } });
        expect(a.map((w) => w.params.bg)).toContain('--ts-toggle-group-pressed-fill-hover');
    });
});
