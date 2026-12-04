// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, expect, it, vi } from 'vitest';
import { compile, type ContentFile } from './compile';
import { buildAtomicCSS } from './emit-atomic';
import { buildComponentsCSS } from './emit-components';
import { buildResetCSS } from './emit-reset';
import { buildTokensCSS, resolveThemeTokens } from './emit-tokens';
import { buildUtilitiesCSS } from './emit-utilities';
import { ConfigError } from './errores-config';
import { configErrorLine } from './mensajes-errores';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { buildRepoConfig } from '../config/pipeline';
import { warningText } from '../generate-cli/mensajes-avisos';
import { buildVocabularyColors } from '../config/scales';
import { buildThemeCss, createTheme, clearTheme } from '../lib/theme/createTheme';
import type { ThemeDef } from '../lib/theme/theme-def';

const repo = buildRepoConfig();
const MIO: ThemeDef = { colors: { brand: '#3b82f6', accent: '#f59e0b' } };
const conTema = (def: Partial<ThemeDef>, extra: Partial<TaishoConfig> = {}): TaishoConfig => ({ ...repo, ...extra, themes: { ...repo.themes, mio: { ...MIO, ...def } } });
const errores = (config: TaishoConfig) => {
    try { deriveThemeVocabulary(config); } catch (e) { if (e instanceof ConfigError) return e.errors; throw e; }
    return [];
};
const modelo = (def: Partial<ThemeDef>, contrastMode?: 'media' | 'off') => {
    const t = deriveThemeVocabulary(conTema(def));
    const entry = t.themeEntries.find((e) => e.name === 'mio')!;
    return resolveThemeTokens(entry, t.userFonts, t.defaultStates, t.userScales, undefined, contrastMode);
};
const html = (clases: string): ContentFile[] => [{ file: 'a.html', content: `<div class="${clases}"></div>` }];

describe('validación de contrastMode y moreContrast', () => {
    it("contrastMode acepta 'media' y 'off'; otro valor corta con su código, en es y en", () => {
        expect(errores(conTema({}, { contrastMode: 'media' }))).toEqual([]);
        expect(errores(conTema({}, { contrastMode: 'off' }))).toEqual([]);
        const e = errores(conTema({}, { contrastMode: 'on' as 'media' }));
        expect(e).toHaveLength(1);
        expect(e[0]).toMatchObject({ path: 'contrastMode', code: 'contrast-mode-invalid' });
        expect(configErrorLine(e[0], 'es')).toContain(`contrastMode tiene un valor inválido ("on"): se usa 'media' u 'off'.`);
        expect(configErrorLine(e[0], 'en')).toContain(`contrastMode has an invalid value ("on"). Use 'media' or 'off'.`);
    });

    it('moreContrast sin la clave, con {} o con adjust y seedFit válidos no da errores', () => {
        expect(errores(conTema({ moreContrast: {} }))).toEqual([]);
        expect(errores(conTema({ moreContrast: { adjust: 'scales', seedFit: { brand: 'keep', danger: 'shift' } } }))).toEqual([]);
    });

    it('moreContrast: false (el error más probable) corta y lleva a contrastMode: off', () => {
        const e = errores(conTema({ moreContrast: false as unknown as ThemeDef['moreContrast'] }));
        expect(e[0]).toMatchObject({ path: 'themes.mio.moreContrast', code: 'more-contrast-invalid' });
        expect(configErrorLine(e[0], 'es')).toContain("tiene que ser un objeto, p. ej. { adjust: 'scales' }. Para apagar el modo se usa contrastMode: 'off' en la config.");
        expect(configErrorLine(e[0], 'en')).toContain("must be an object, e.g. { adjust: 'scales' }. To turn the mode off, use contrastMode: 'off' in the config.");
    });

    it('adjust inválido corta con la ruta exacta', () => {
        const e = errores(conTema({ moreContrast: { adjust: 'text' as 'aliases' } }));
        expect(e[0]).toMatchObject({ path: 'themes.mio.moreContrast.adjust', code: 'more-contrast-adjust-invalid' });
        expect(configErrorLine(e[0], 'es')).toContain(`tiene un valor inválido ("text"): tiene que ser 'aliases' o 'scales'.`);
        expect(configErrorLine(e[0], 'en')).toContain(`has an invalid value ("text"). It must be 'aliases' or 'scales'.`);
    });

    it('una subclave desconocida sugiere la parecida', () => {
        const e = errores(conTema({ moreContrast: { ajust: 'scales' } as ThemeDef['moreContrast'] }));
        expect(e[0]).toMatchObject({ path: 'themes.mio.moreContrast.ajust', code: 'theme-key-unknown' });
        expect(configErrorLine(e[0], 'es')).toContain('¿Se quiso decir "adjust"?');
    });

    it('moreContrast.seedFit reusa los errores de seedFit con su ruta', () => {
        const valor = errores(conTema({ moreContrast: { seedFit: { brand: 'maybe' as 'keep' } } }));
        expect(valor[0]).toMatchObject({ path: 'themes.mio.moreContrast.seedFit.brand', code: 'seed-fit-value-invalid' });
        const clave = errores(conTema({ moreContrast: { seedFit: { marca: 'keep' } } }));
        expect(clave[0]).toMatchObject({ path: 'themes.mio.moreContrast.seedFit.marca', code: 'seed-fit-key-unknown' });
    });
});

describe("contrastMode: 'off' deja el CSS como antes", () => {
    it('ningún emisor nombra prefers-contrast sin el modo; con él, todos lo traen', () => {
        const colores = buildVocabularyColors({ brand: '#3b82f6' }, { success: '#16A34A', danger: '#D42424' });
        for (const css of [buildResetCSS(), buildAtomicCSS(colores, {}), buildUtilitiesCSS(), buildComponentsCSS({}, { danger: '#D42424' })]) expect(css).not.toContain('prefers-contrast');
        expect(buildResetCSS('class', undefined, undefined, 'media')).toContain('prefers-contrast: more');
        expect(buildAtomicCSS(colores, {}, undefined, 'media')).toContain('prefers-contrast: more');
        expect(buildUtilitiesCSS(undefined, 'media')).toContain('prefers-contrast: more');
        expect(buildComponentsCSS({}, { danger: '#D42424' }, undefined, false, 'media')).toContain('prefers-contrast: more');
    });

    it('el CSS completo y el de los tokens no traen el bloque con off, y con media sólo suman', () => {
        const apagado = compile(conTema({}, { contrastMode: 'off' }), html('ts button focus-ring')).css;
        const encendido = compile(conTema({}, { contrastMode: 'media' }), html('ts button focus-ring')).css;
        expect(apagado).not.toContain('prefers-contrast');
        expect(encendido).toContain('prefers-contrast: more');
        expect(compile(conTema({}), html('ts button')).css).toBe(encendido.replace(/x/g, 'x') && compile(conTema({}, { contrastMode: 'media' }), html('ts button')).css);
        expect(buildTokensCSS(modelo({}, 'off'))).not.toContain('prefers-contrast');
        expect(buildTokensCSS(modelo({}, 'media'))).toContain('@media (prefers-contrast: more) {\n  :root {');
        expect(modelo({}, 'off').mas).toBeUndefined();
    });

    it('con off, buildThemeCss (runtime) no trae el bloque; con media, sí, y el resto del CSS es el mismo', () => {
        const apagado = buildThemeCss({ colors: { brand: '#3b82f6' } }, { contrastMode: 'off' });
        const encendido = buildThemeCss({ colors: { brand: '#3b82f6' } });
        expect(apagado).not.toContain('prefers-contrast');
        expect(encendido).toContain('@media (prefers-contrast: more){:root{');
        expect(encendido.replace(/@media \(prefers-contrast: more\)\{:root\{[^}]*\}\}/g, '').replace(/ {2}@media \(prefers-contrast: more\) \{[\s\S]*?\n {2}\}\n(?=\})/g, '')).toBe(apagado);
    });
});

describe('el bloque de más contraste', () => {
    it('va después del P3 y antes del respaldo sin light-dark, con una declaración por línea (la poda las alcanza)', () => {
        const css = buildTokensCSS(modelo({}));
        const masIni = css.indexOf('@media (prefers-contrast: more) {');
        expect(masIni).toBeGreaterThan(css.indexOf('@media (prefers-reduced-motion'));
        expect(masIni).toBeLessThan(css.indexOf('@supports not (color: light-dark'));
        const bloque = css.slice(masIni, css.indexOf('\n@supports not'));
        expect(bloque).toMatch(/^@media \(prefers-contrast: more\) \{\n {2}:root \{\n( {4}--[\w-]+: .+;\n)+ {2}\}\n\}\n/);
    });

    it('el respaldo sin light-dark lo repite al final, con los alias redeclarados', () => {
        const css = buildTokensCSS(modelo({}));
        const respaldo = css.slice(css.indexOf('@supports not (color: light-dark'));
        const mas = respaldo.slice(respaldo.indexOf('@media (prefers-contrast: more)'));
        expect(mas).toContain('.scheme-light, .dark, .scheme-dark {');
        expect(mas).toMatch(/--color-brand-solid: var\(--color-brand-\d+\);/);
        expect(mas).toMatch(/\.dark, \.scheme-dark \{[^}]*--color-brand-500-contrast: var\(--color-(white|black)\);/);
    });

    it("con 'aliases' las escalas no cambian; con 'scales' se rehacen el 500 y el 600", () => {
        const aliases = buildTokensCSS(modelo({ moreContrast: { adjust: 'aliases' } }));
        const scales = buildTokensCSS(modelo({ moreContrast: { adjust: 'scales' } }));
        const mas = (css: string) => css.slice(css.indexOf('@media (prefers-contrast: more)'), css.indexOf('\n@supports not'));
        expect(mas(aliases)).not.toMatch(/--color-brand-(500|600): /);
        expect(mas(scales)).toMatch(/--color-brand-500: /);
        expect(mas(scales)).toMatch(/--color-brand-600: /);
        expect(modelo({}).mas?.root).toEqual(modelo({ moreContrast: { adjust: 'aliases' } }).mas?.root);
    });

    it('un tema locked ignora moreContrast, como cualquier otro override', () => {
        expect(modelo({ locked: true, moreContrast: { adjust: 'scales' } }).mas).toEqual(modelo({ locked: true }).mas);
    });

    it('la franja, el texto y el contorno de cada estado y el subtle se redeclaran', () => {
        const root = modelo({}).mas!.root;
        const v = (n: string) => root.find(([k]) => k === n);
        expect(v('--ts-color-danger')?.[1]).toBe('var(--color-danger-700)');
        expect(v('--ts-color-danger-contrast')?.[1]).toBe('var(--color-danger-700-contrast)');
        expect(v('--ts-color-danger-text')?.[1]).toBe('var(--color-danger-800)');
        expect(v('--ts-color-danger-border')?.[1]).toMatch(/^var\(--color-danger-\d+\)$/);
        expect(v('--ts-color-subtle')?.[1]).toBe('var(--color-gray-800)');
        expect(v('--ts-focus-ring-color')?.[1]).toBe('var(--color-gray-1000)');
    });
});

describe('el CSS del sistema en más contraste', () => {
    const css = compile(conTema({}, { contrastMode: 'media' }), html('ts button focus-ring')).css;

    it('el foco pasa a un doble aro sin halo', () => {
        expect(css).toContain('@media (prefers-contrast: more) { box-shadow: 0 0 0 var(--ts-border-width-2) var(--color-background-100), 0 0 0 calc(var(--ts-border-width-2) * 2) var(--_focus, var(--ts-focus-ring-color, var(--color-brand-solid))), var(--ts-sh, 0 0 transparent); }');
    });
    it('el contorno de los campos es el gris opaco que el motor midió (3:1), igual en el modo normal y en más contraste', () => {
        expect(css).toContain('--_f-ring: var(--ts-color-field-box-border, var(--color-gray-600)); --_f-ring-hover: var(--ts-color-field-box-border-hover, var(--color-gray-700)); outline: none;');
        expect(css).not.toContain('grayAlpha-200); --_f-ring-hover');
    });
    it('el error del campo sube de 600/700 a 700/800 con más contraste', () => {
        expect(css).toContain('--_f-ring: var(--color-danger-600); --_f-ring-hover: var(--color-danger-700); --_focus: var(--color-danger-solid-border); @media (prefers-contrast: more) { --_focus: var(--color-danger-700); } @media (prefers-contrast: more) { --_f-ring: var(--color-danger-700); --_f-ring-hover: var(--color-danger-800); }');
    });
    it('el foco con color de estado sigue al borde del sólido y con más contraste pasa al 700', () => {
        expect(css).toContain('--_focus: var(--color-danger-solid-border); @media (prefers-contrast: more) { --_focus: var(--color-danger-700); }');
    });
    it('los links se subrayan con el color del texto (y el hover engrosa el subrayado) y el placeholder sigue al token que mide el motor', () => {
        expect(css).toContain('@media (prefers-contrast: more) { text-decoration-color: currentColor; }');
        const componentes = buildComponentsCSS({}, { danger: '#D42424' }, undefined, false, 'media');
        expect(componentes).toContain('&:hover { @media (prefers-contrast: more) { text-decoration-thickness: var(--ts-border-width-2); } }');
        expect(css).toContain('@media (prefers-contrast: more) { ::placeholder { color: var(--ts-color-placeholder, var(--ts-color-subtle, var(--color-gray-800))); } }');
        expect(componentes).toContain('&::placeholder { @apply ts-color-subtle; @media (prefers-contrast: more) { color: var(--ts-color-placeholder, var(--ts-color-subtle)); } }');
    });
    it('los grises fijos de los componentes pasan al texto sutil del motor y el hover de las pestañas a copy; el anillo de las insignias de color sigue su borde medido', () => {
        expect(css).toContain('color: var(--color-gray-600); @media (prefers-contrast: more) { color: var(--ts-color-subtle); }');
        expect(css).not.toContain('@media (prefers-contrast: more) { color: var(--color-gray-800); }');
        expect(buildComponentsCSS({ brand: '#3b82f6' }, { danger: '#D42424' }, undefined, false, 'media')).toContain('--ts-ring-c: var(--ts-color-brand-border, var(--color-brand-200));');
        expect(css).toContain('@media (prefers-contrast: more) { color: var(--ts-color-copy); }');
    });
    it('un tema deshabilitado (disabled) no cambia: nada de lo que se redeclara apunta a los estados deshabilitados', () => {
        const componentes = buildComponentsCSS({}, { danger: '#D42424' }, undefined, false, 'media');
        for (const linea of componentes.split('\n')) if (/:disabled|is-disabled/.test(linea)) expect(linea).not.toContain('prefers-contrast');
    });
});

describe('avisos del modo', () => {
    it("un literal que no llega a su piso se reemplaza y avisa (⚠): focusRing a 3:1 y semantic.subtle a 7:1", () => {
        const m = modelo({ focusRing: 'var(--color-gray-200)', semantic: { subtle: 'var(--color-gray-500)' } });
        const avisos = m.warnings.filter((a) => a.code === 'more-contrast-override');
        expect(avisos.map((a) => a.params)).toEqual(expect.arrayContaining([
            expect.objectContaining({ key: 'focusRing', target: 3, used: 'var(--color-gray-1000)', mode: 'light' }),
            expect.objectContaining({ key: 'semantic.subtle', target: 7, used: 'var(--color-gray-800)', mode: 'dark' }),
        ]));
        expect(m.mas!.root.find(([k]) => k === '--ts-focus-ring-color')?.[1]).toBe('var(--color-gray-1000)');
        const a = avisos.find((x) => x.code === 'more-contrast-override' && x.params.key === 'focusRing')!;
        expect(warningText(a, 'es')).toContain('focusRing (var(--color-gray-200))');
        expect(warningText(a, 'en')).toContain('below 3:1 (non-text)');
        expect(warningText(a, 'es')).toContain('Para resolverlo se escribe otro valor en focusRing que llegue a 3:1.');
        expect(warningText(a, 'en')).toContain('write a different value for focusRing that reaches 3:1.');
        expect(warningText(a, 'en')).not.toContain('literal');
    });

    it('un literal que llega se respeta: no se redeclara ni se avisa', () => {
        const m = modelo({ focusRing: 'var(--color-gray-900)', semantic: { subtle: 'var(--color-gray-900)' } });
        expect(m.warnings.filter((a) => a.code === 'more-contrast-override')).toEqual([]);
        expect(m.mas!.root.find(([k]) => k === '--ts-color-subtle')).toBeUndefined();
        expect(m.mas!.root.find(([k]) => k === '--ts-focus-ring-color')).toBeUndefined();
    });

    it("seedFit: 'keep' sin entrada en moreContrast se mueve y avisa (ℹ) con la línea exacta; con su entrada, no", () => {
        const sin = modelo({ colors: { brand: '#767676' }, seedFit: { brand: 'keep' } });
        const moved = sin.warnings.filter((a) => a.code === 'more-contrast-seed-moved');
        expect(moved.length).toBeGreaterThan(0);
        expect(warningText(moved[0], 'es')).toContain("`moreContrast: { seedFit: { brand: 'keep' } }`");
        expect(warningText(moved[0], 'en')).toContain("`moreContrast: { seedFit: { brand: 'shift' } }`");
        const con = modelo({ colors: { brand: '#767676' }, seedFit: { brand: 'keep' }, moreContrast: { seedFit: { brand: 'keep' } } });
        expect(con.warnings.filter((a) => a.code === 'more-contrast-seed-moved')).toEqual([]);
        expect(con.mas!.root.find(([k]) => k === '--color-brand-solid')).toBeUndefined();
    });

    it("un tema con blanco y negro fijos poco extremos deja pares bajo 7:1 y lo dice (ℹ) con la estrategia que llega a más", () => {
        const medio = { gray: { '100': 'oklch(0.7 0 0)', '1000': 'oklch(0.5 0 0)' } };
        const def = { neutral: { light: medio, dark: medio, fixed: { white: 'oklch(0.75 0 0)', black: 'oklch(0.45 0 0)' } } };
        const aviso = modelo(def).warnings.find((a) => a.code === 'more-contrast-low');
        if (aviso?.code !== 'more-contrast-low') throw new Error('se esperaba more-contrast-low');
        expect(aviso.params.pairs.length).toBeLessThanOrEqual(3);
        expect(aviso.params.total).toBeGreaterThanOrEqual(aviso.params.pairs.length);
        expect(aviso.params.pairs[0].ratio).toBeLessThan(7);
        expect(aviso.params.pairs[0].ratio).toBeGreaterThanOrEqual(aviso.params.pairs[0].normal);
        expect(warningText(aviso, 'es')).toContain("Con `moreContrast: { adjust: 'scales' }` puede llegar a más.");
        expect(warningText(aviso, 'en')).toContain("With `moreContrast: { adjust: 'scales' }` it can reach more.");
        // Con 'scales' los pasos se rehacen y el par llega: no queda nada que avisar.
        expect(modelo({ ...def, moreContrast: { adjust: 'scales' } }).warnings.filter((a) => a.code === 'more-contrast-low')).toEqual([]);
        expect(warningText({ code: 'more-contrast-low', params: { ...aviso.params, adjust: 'scales' } }, 'es')).toContain('Es el máximo con esa semilla.');
    });

    it('sin el modo no hay avisos suyos', () => {
        expect(modelo({ focusRing: 'var(--color-gray-200)' }, 'off').warnings.filter((a) => a.code.startsWith('more-contrast'))).toEqual([]);
    });
});

describe('createTheme: opción contrastMode y avisos en el navegador', () => {
    it("con 'off' el CSSStyleSheet no trae el bloque; sin la opción, sí", () => {
        const aplicados: string[] = [];
        class Hoja { replaceSync(c: string) { aplicados.push(c); } }
        vi.stubGlobal('CSSStyleSheet', Hoja);
        vi.stubGlobal('document', { adoptedStyleSheets: [] });
        createTheme({ colors: { brand: '#3b82f6' } });
        createTheme({ colors: { brand: '#3b82f6' } }, { contrastMode: 'off' });
        clearTheme();
        vi.unstubAllGlobals();
        expect(aplicados[0]).toContain('prefers-contrast');
        expect(aplicados[1]).not.toContain('prefers-contrast');
    });

    it('un literal que no llega avisa por console.warn, una sola vez', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        class Hoja { replaceSync() {} }
        vi.stubGlobal('CSSStyleSheet', Hoja);
        vi.stubGlobal('document', { adoptedStyleSheets: [] });
        const def: ThemeDef = { colors: { brand: '#3b82f6' }, focusRing: 'var(--color-gray-100)' };
        createTheme(def);
        createTheme(def);
        clearTheme();
        vi.unstubAllGlobals();
        const llamadas = warn.mock.calls.filter(([m]) => String(m).includes('focusRing (var(--color-gray-100))') && String(m).includes('con más contraste'));
        expect(llamadas).toHaveLength(2);
        // Además, en el modo normal el valor se respeta y avisa que deja el par fuera del contrato (una vez por modo).
        expect(warn.mock.calls.filter(([m]) => String(m).includes('focusRing (var(--color-gray-100))') && String(m).includes('fuera del contrato'))).toHaveLength(2);
        warn.mockRestore();
    });

    it('el runtime con focusRing propio y un tema sin él redeclaran el foco en más contraste', () => {
        expect(buildThemeCss({ colors: { brand: '#3b82f6' } })).toContain('--ts-focus-ring-color:var(--color-gray-1000);');
        expect(buildThemeCss({ colors: { brand: '#3b82f6' }, focusRing: 'var(--color-gray-1000)' })).not.toMatch(/prefers-contrast: more\)\{:root\{[^}]*--ts-focus-ring-color/);
    });
});
