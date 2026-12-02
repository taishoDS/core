// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, vi } from 'vitest';
import type { ThemeEntry } from '../config/taisho.types';
import { buildTokensCSS, resolveThemeTokens } from './emit-tokens';
import { defineExtension, validateExtension } from './extension';
import { ConfigError, type ConfigKeyError } from './errores-config';
import { configErrorLine } from './mensajes-errores';
import { deriveThemeVocabulary } from './vocabulary';
import { configMinima } from './extension-acme.fixture';
import type { ValorToken } from '../lib/theme/theme-def';

// Un componente de prueba del Core (no existe en el producto): declara sus tokens como lo haría una extensión.
vi.mock('./tokens-core', () => ({
    COMPONENTES_DEL_CORE: {
        'probe-widget': {
            roots: ['probewidget'],
            tokens: { pad: '1rem', gap: '0.5rem', size: { comfortable: '24px', compact: '20px' }, fill: '#1d4ed8', 'fill-text': '#ffffff', wait: '200ms' },
            tipos: { pad: 'length', gap: 'length', size: 'length', fill: 'color', 'fill-text': 'color', wait: 'duration' },
            pares: [{ fg: 'fill-text', bg: 'fill', target: 4.5 }],
        },
    },
}));

const DEFAULTS = { success: '#16A34A', warning: '#D97706', danger: '#DC2626', info: '#2563EB' };
type Cambios = Record<string, Record<string, ValorToken>>;
const entrada = (components?: Cambios): ThemeEntry =>
    ({ name: 'x', group: 'root', def: { colors: { brand: '#4F46E5' }, ...(components && { components }) } }) as ThemeEntry;
const modelo = (components?: Cambios, ext = {}) => resolveThemeTokens(entrada(components), {}, DEFAULTS, undefined, ext);
const css = (components?: Cambios, ext = {}) => buildTokensCSS(modelo(components, ext));
const compacto = (c: string) => c.slice(c.indexOf(':where(.ts).compact {'));
const errores = (components: Cambios, ext = {}): ConfigKeyError[] => {
    try { deriveThemeVocabulary(configMinima({ themes: { taisho: { colors: { brand: '#4F46E5' }, components } } }), ext); } catch (e) { return [...(e as ConfigError).errors]; }
    return [];
};
const es = (e: ConfigKeyError) => configErrorLine(e, 'es');
const en = (e: ConfigKeyError) => configErrorLine(e, 'en');

describe('tokens de componente del Core: emisión', () => {
    it('el tema emite sólo lo que cambia: el valor de fábrica es el respaldo del CSS del componente', () => {
        const c = css();
        for (const k of ['pad', 'gap', 'fill', 'fill-text', 'wait']) expect(c).not.toContain(`--ts-probewidget-${k}:`);
    });
    it('lo que el tema cambia sale con su valor, y sólo eso', () => {
        const c = css({ 'probe-widget': { pad: '2rem' } });
        expect(c).toContain('--ts-probewidget-pad: 2rem;');
        expect(c).not.toContain('--ts-probewidget-gap:');
    });
    it('un token con densidad sale siempre: el cómodo en :root y el compacto con los demás compactos', () => {
        const c = css();
        expect(c.slice(0, c.indexOf(':where(.ts).compact {'))).toContain('--ts-probewidget-size: 24px;');
        expect(compacto(c)).toContain('--ts-probewidget-size: 20px;');
        expect(compacto(c)).not.toContain('--ts-probewidget-size: 24px;');
    });
    it('el tema cambia un token de densidad con un texto (vale para las dos) o con { comfortable, compact }', () => {
        const uno = css({ 'probe-widget': { size: '30px' } });
        expect(uno).toContain('--ts-probewidget-size: 30px;');
        expect(compacto(uno)).toContain('--ts-probewidget-size: 30px;');
        const dos = css({ 'probe-widget': { size: { comfortable: '32px', compact: '26px' } } });
        expect(dos).toContain('--ts-probewidget-size: 32px;');
        expect(compacto(dos)).toContain('--ts-probewidget-size: 26px;');
    });
    it('un token de texto que el tema cambia con { comfortable, compact } pasa a distinguir densidad', () => {
        const c = css({ 'probe-widget': { pad: { comfortable: '2rem', compact: '1rem' } } });
        expect(c).toContain('--ts-probewidget-pad: 2rem;');
        expect(compacto(c)).toContain('--ts-probewidget-pad: 1rem;');
    });
    it('el modelo (DTCG, colores) conserva los valores de fábrica aunque no se emitan', () => {
        const m = modelo();
        expect(m.components['probe-widget'].tokens.pad).toBe('1rem');
        expect(m.components['probe-widget'].emitidos).toEqual(['size']);
    });
});

describe('tokens de componente: validación', () => {
    it('la config acepta el slug del Core sin extensiones instaladas', () => {
        expect(errores({ 'probe-widget': { pad: '2rem', size: { comfortable: '1px', compact: '2px' } } })).toEqual([]);
    });
    it('una clave que el componente no declara es error, con sugerencia', () => {
        const [e] = errores({ 'probe-widget': { pda: '2rem' } });
        expect(e).toEqual({ path: 'themes.taisho.components.probe-widget.pda', code: 'theme-component-token-unknown', params: { slug: 'probe-widget', key: 'pda', suggestion: 'pad' } });
    });
    it('un valor inseguro es error, también dentro de { comfortable, compact }', () => {
        expect(errores({ 'probe-widget': { pad: '1px;' } }).length).toBeGreaterThan(0);
        const [e] = errores({ 'probe-widget': { size: { comfortable: '1px', compact: '1px;' } } });
        expect(e.path).toBe('themes.taisho.components.probe-widget.size.compact');
    });
    it('un valor de otro tipo es error: pad: "red", un color que es una medida, una duración que es un color', () => {
        const [e] = errores({ 'probe-widget': { pad: 'red' } });
        expect(e).toEqual({ path: 'themes.taisho.components.probe-widget.pad', code: 'theme-component-token-type', params: { slug: 'probe-widget', key: 'pad', type: 'length', value: 'red' } });
        expect(es(e)).toBe('taisho config: themes.taisho.components.probe-widget.pad "red" no es una medida (como 1rem o 8px), que es lo que pide "pad" de "probe-widget".');
        expect(en(e)).toBe('taisho config: themes.taisho.components.probe-widget.pad "red" isn\'t a length (like 1rem or 8px), which is what "pad" of "probe-widget" requires.');
        expect(errores({ 'probe-widget': { fill: '1rem' } })[0].code).toBe('theme-component-token-type');
        expect(errores({ 'probe-widget': { wait: '#fff' } })[0].code).toBe('theme-component-token-type');
        expect(errores({ 'probe-widget': { size: { comfortable: '1px', compact: 'red' } } })[0].path).toBe('themes.taisho.components.probe-widget.size.compact');
    });
    it('los valores válidos de cada tipo pasan: var(), calc(), 0, color-mix(), hex', () => {
        expect(errores({ 'probe-widget': { pad: 'var(--ts-space-base)', gap: 'calc(1rem + 2px)', size: '0', fill: 'color-mix(in oklch, red, blue)', 'fill-text': '#fff', wait: 'var(--ts-duration-200)' } })).toEqual([]);
    });
    it('un componente del Core sin tokens (button) tiene su propio error; uno que no existe, el de «desconocido»', () => {
        const [sin] = errores({ button: { pad: '1px' } });
        expect(sin).toEqual({ path: 'themes.taisho.components.button', code: 'theme-component-no-tokens', params: { slug: 'button' } });
        expect(es(sin)).toBe('taisho config: themes.taisho.components.button "button" no tiene tokens que se cambien desde el tema.');
        expect(en(sin)).toBe('taisho config: themes.taisho.components.button "button" has no tokens that can be changed from the theme.');
        const [no] = errores({ 'nada-aqui': { pad: '1px' } });
        expect(no.code).toBe('theme-component-unknown');
        expect(es(no)).toBe('taisho config: themes.taisho.components.nada-aqui no es un componente con tokens del Core ni de una extensión instalada ("nada-aqui").');
        expect(en(no)).toBe('taisho config: themes.taisho.components.nada-aqui isn\'t a Core component with tokens nor one from an installed extension ("nada-aqui").');
    });
    it('una extensión que usa la raíz de un componente del Core choca', () => {
        const e = validateExtension({ components: { 'acme-w': { roots: ['probewidget'], css: '' } } }, '@acme/ui');
        expect(e.map((x) => x.code)).toContain('ext-conflicts-core');
    });
});

describe('contraste de un par de componente', () => {
    const avisos = (c: Cambios) => modelo(c).warnings.filter((w) => w.code === 'contrast-pair-override');
    it('sin cambios del tema no se mide: el valor de fábrica ya lo garantiza el registro', () => {
        expect(avisos({})).toEqual([]);
        expect(avisos({ 'probe-widget': { pad: '2rem' } })).toEqual([]);
    });
    it('cambiar el relleno a un color que no sostiene el texto avisa en claro y en oscuro (cuenta para --strict)', () => {
        const a = avisos({ 'probe-widget': { fill: '#ffee00' } });
        expect(a.map((x) => (x.params as { mode: string }).mode).sort()).toEqual(['dark', 'light']);
        expect(a[0].params).toMatchObject({ key: 'components.probe-widget', fg: '--ts-probewidget-fill-text', bg: '--ts-probewidget-fill', target: 4.5, value: 'fill: #ffee00' });
    });
    it('cambiar el texto del relleno también se mide, contra el relleno de fábrica', () => {
        expect(avisos({ 'probe-widget': { 'fill-text': '#1d4ed8' } }).length).toBe(2);
    });
    it('cambiar los dos a un par que llega no avisa', () => {
        expect(avisos({ 'probe-widget': { fill: '#ffee00', 'fill-text': '#000000' } })).toEqual([]);
    });
});

describe('tokens de una extensión: densidad, tipos y pares', () => {
    const acme = defineExtension({
        components: {
            'acme-w': {
                roots: ['acmew'], css: '',
                tokens: { pad: '1rem', size: { comfortable: '24px', compact: '20px' }, fill: '#1d4ed8', 'fill-text': '#fff' },
                tipos: { pad: 'length', fill: 'color', 'fill-text': 'color' },
                pares: [{ fg: 'fill-text', bg: 'fill', target: 4.5 }],
            },
        },
    });
    const P = '@acme/ui';
    it('la extensión emite todos sus tokens, y el compacto con los compactos', () => {
        const c = css(undefined, { [P]: acme });
        expect(c).toContain('--ts-acmew-pad: 1rem;');
        expect(c).toContain('--ts-acmew-size: 24px;');
        expect(compacto(c)).toContain('--ts-acmew-size: 20px;');
    });
    it('es válida; el tema la valida con los mismos tipos y mide su par', () => {
        expect(validateExtension(acme, P)).toEqual([]);
        expect(errores({ 'acme-w': { pad: 'red' } }, { [P]: acme })[0].code).toBe('theme-component-token-type');
        const w = modelo({ 'acme-w': { fill: '#ffee00' } }, { [P]: acme }).warnings.filter((x) => x.code === 'contrast-pair-override');
        expect(w.length).toBe(2);
    });
    it('un valor de densidad mal armado, un tipo que no cuadra y un par que no existe son errores', () => {
        const mala = (c: object) => validateExtension({ components: { 'acme-w': { roots: ['acmew'], css: '', ...c } } }, P);
        expect(mala({ tokens: { size: { comfortable: '1px', compact: '1px;' } } })[0].path).toBe(`extensions["${P}"].components.acme-w.tokens.size.compact`);
        const m = (c: object) => mala(c).map((x) => (x.params as { reason?: string }).reason);
        expect(m({ tokens: { pad: 'red' }, tipos: { pad: 'length' } })).toEqual(['type-mismatch']);
        expect(m({ tokens: { pad: '1px' }, tipos: { otra: 'length' } })).toEqual(['type-unknown-key']);
        expect(m({ tokens: { pad: '1px' }, tipos: { pad: 'size' } })).toEqual(['type-invalid']);
        expect(m({ tokens: { a: '#fff' }, tipos: { a: 'color' }, pares: [{ fg: 'a', bg: 'b', target: 4.5 }] })).toEqual(['pair-unknown-token']);
        expect(m({ tokens: { a: '#fff', b: '1px' }, tipos: { a: 'color', b: 'length' }, pares: [{ fg: 'a', bg: 'b', target: 4.5 }] })).toEqual(['pair-not-color']);
        expect(m({ tokens: { a: '#fff', b: '#000' }, tipos: { a: 'color', b: 'color' }, pares: [{ fg: 'a', bg: 'b', target: 5 }] })).toEqual(['pair-target']);
        const [e] = mala({ tokens: { pad: 'red' }, tipos: { pad: 'length' } });
        expect(es(e)).toContain('el valor de fábrica no es del tipo declarado ("pad", componente "acme-w")');
        expect(en(e)).toContain('the factory value isn\'t of the declared type ("pad", component "acme-w")');
    });
});
