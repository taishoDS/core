// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { compile } from './compile';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { resolveThemeTokens, buildTokensCSS } from './emit-tokens';
import { buildThemeCss } from '../lib/theme/createTheme';
import { buildRepoConfig } from '../config/pipeline';
import { ConfigError } from './errores-config';
import { configErrorLine } from './mensajes-errores';
import { avisosDeCheck } from './avisos-check';
import { buildTokensDTCG } from './emit-dtcg';
import { crearTraductorTailwind, type NoConvertida } from './migrar-tailwind';
import { construirMapa, vigentesDe, plantillaGridCols } from './tailwind-map';
import { leerEmitidos } from './naming-emitidos';
import { escalasDe } from './naming-table';
import { buildVocabularyColors } from '../config/scales';
import { userColors, userStates, userGridMins } from '../config/taisho.user';
import { textoMotivo } from '../generate-cli/mensajes-avisos';
import { warningLine } from '../generate-cli/mensajes-avisos';
import type { ThemeDef } from '../config/taisho.types';

const repo = buildRepoConfig();
const MIO: ThemeDef = { colors: { brand: '#3b82f6' } };
const FILA = 'minmax(0,2fr) 7rem 7rem';
const conExtend = (gridCols: Record<string, string>, tema: Partial<ThemeDef> = {}): TaishoConfig => ({
    ...repo, extend: { gridCols }, themes: { ...repo.themes, mio: { ...MIO, ...tema } },
});
const errores = (config: TaishoConfig) => {
    try { deriveThemeVocabulary(config); } catch (e) { if (e instanceof ConfigError) return e.errors; throw e; }
    return [];
};
const mensaje = (config: TaishoConfig) => {
    try { deriveThemeVocabulary(config); } catch (e) { return (e as Error).message; }
    return '';
};
const tokensDe = (config: TaishoConfig, nombre = 'mio') => {
    const v = deriveThemeVocabulary(config);
    return buildTokensCSS(resolveThemeTokens(v.themeEntries.find((e) => e.name === nombre)!, v.userFonts, v.defaultStates, v.userScales));
};

describe('extend.gridCols: plantillas de columnas con nombre', () => {
    const config = conExtend({ 'form-row': FILA });

    it('emite la utilidad, que lee el token', () => {
        const css = compile(config, []).css;
        expect(css).toContain(':where(.ts).grid-cols-form-row {');
        expect(css).toContain('grid-template-columns: var(--ts-grid-cols-form-row)');
    });
    it('el token sale en todos los temas, también los locked', () => {
        const v = deriveThemeVocabulary(config);
        expect(v.themeEntries.some((e) => e.def.locked)).toBe(true);
        for (const e of v.themeEntries) expect(tokensDe(config, e.name)).toContain(`--ts-grid-cols-form-row: ${FILA};`);
    });
    it('sin extend la salida es la de siempre', () => {
        const base = compile(repo, []).css;
        expect(base).not.toContain('grid-cols-form-row');
        expect(base).not.toContain('--ts-grid-cols-');
        expect(tokensDe(conExtend({}))).not.toContain('--ts-grid-cols-');
    });
    it('el conteo (grid-cols-3) no cambia', () => {
        expect(compile(config, []).css).toContain('grid-template-columns: repeat(3, minmax(0, 1fr))');
    });
});

describe('themes.<t>.gridCols: el tema cambia el valor', () => {
    it('cambia el valor del token de un nombre sumado', () => {
        const t = tokensDe(conExtend({ 'form-row': FILA }, { gridCols: { 'form-row': '1fr 10rem' } }));
        expect(t).toContain('--ts-grid-cols-form-row: 1fr 10rem;');
        expect(t).not.toContain(FILA);
    });
    it('un tema locked ignora el valor y recibe el de extend', () => {
        const c = conExtend({ 'form-row': FILA });
        c.themes = { ...c.themes, taisho: { ...c.themes.taisho, gridCols: { 'form-row': '9fr' } } };
        expect(tokensDe(c, 'taisho')).toContain(`--ts-grid-cols-form-row: ${FILA};`);
    });
    it('un nombre que no se declaró en extend es un Error que manda a extend.gridCols', () => {
        const c = conExtend({}, { gridCols: { 'form-row': FILA } });
        expect(errores(c).map((x) => [x.path, x.code])).toEqual([['themes.mio.gridCols.form-row', 'theme-name-unknown']]);
        expect(mensaje(c)).toContain('extend.gridCols.form-row');
    });
    it('createTheme (en el navegador) repite el token que el tema cambia', () => {
        const css = buildThemeCss({ ...MIO, gridCols: { 'form-row': '1fr 10rem' } });
        expect(css).toContain('--ts-grid-cols-form-row:1fr 10rem;');
    });
});

describe('validación de extend.gridCols', () => {
    it('un nombre sólo de números choca con grid-cols-3', () => {
        const e = errores(conExtend({ '13': '1fr 2fr' }));
        expect(e.map((x) => [x.path, x.code])).toEqual([['extend.gridCols.13', 'scale-name-only-digits']]);
        expect(mensaje(conExtend({ '3': '1fr' }))).toContain('no puede ser sólo números');
    });
    it('un nombre con mayúsculas o símbolos es inválido', () => {
        expect(errores(conExtend({ 'Form_Row': FILA })).map((x) => x.code)).toEqual(['scale-name-invalid']);
    });
    it('el valor pasa por validarValor', () => {
        expect(errores(conExtend({ a: '' })).map((x) => x.code)).toEqual(['empty-value']);
        expect(errores(conExtend({ a: '1fr; color: red' })).map((x) => x.code)).toEqual(['unsafe-value']);
        expect(errores(conExtend({ a: 3 as unknown as string })).map((x) => x.code)).toEqual(['value-not-string']);
    });
    it('el mensaje sale en inglés con lang en', () => {
        const e = errores(conExtend({ '13': '1fr' }))[0];
        expect(configErrorLine(e, 'en')).toContain("can't be only digits");
        expect(configErrorLine(e, 'es')).toContain('no puede ser sólo números');
    });
});

describe('a demanda y con variantes', () => {
    const config = conExtend({ 'form-row': FILA, 'sidebar': '16rem 1fr' });

    it('sólo entra la plantilla que el contenido nombra', () => {
        const css = compile(config, [{ file: 'a.html', content: '<div class="ts grid grid-cols-form-row"></div>' }], { onDemand: true }).css;
        expect(css).toContain('.grid-cols-form-row {');
        expect(css).not.toContain('grid-cols-sidebar');
    });
    it('grid-cols-* en el safelist incluye las plantillas con nombre', () => {
        const css = compile({ ...config, safelist: ['grid-cols-*'] }, [], { onDemand: true }).css;
        expect(css).toContain(':where(.ts).grid-cols-form-row {');
        expect(css).toContain(':where(.ts).grid-cols-sidebar {');
    });
    it('acepta responsive y estados', () => {
        const css = compile(config, [{ file: 'a.html', content: '<div class="ts grid grid-cols-1 md:grid-cols-form-row hover:grid-cols-sidebar"></div>' }], { onDemand: true }).css;
        expect(css).toMatch(/@media \(width >= 768px\) \{\s*:where\(\.ts\)\.md\\:grid-cols-form-row \{ grid-template-columns: var\(--ts-grid-cols-form-row\)/);
        expect(css).toContain('hover\\:grid-cols-sidebar:hover');
    });
    it('check reconoce la declarada y avisa la no declarada con sugerencia', () => {
        const avisos = avisosDeCheck([{ file: 'a.html', content: '<div class="ts grid grid-cols-form-row grid-cols-form-rwo"></div>' }], config);
        expect(avisos.map((a) => [a.code, a.suggestion])).toEqual([['unknown-class', 'grid-cols-form-row']]);
    });
    it('check reconoce la variable del token', () => {
        const css = '.fila { grid-template-columns: var(--ts-grid-cols-form-row); } .mala { grid-template-columns: var(--ts-grid-cols-form-rwo); }';
        const avisos = avisosDeCheck([{ file: 'a.css', content: css }], config);
        expect(avisos.map((a) => a.code)).toEqual(['unknown-var']);
    });
});

describe('exportación DTCG', () => {
    it('no incluye las plantillas: una lista de pistas no es un tipo DTCG', () => {
        const c = conExtend({ 'form-row': FILA });
        const v = deriveThemeVocabulary(c);
        const entry = v.themeEntries.find((e) => e.name === 'mio')!;
        const arbol = buildTokensDTCG(entry, resolveThemeTokens(entry, v.userFonts, v.defaultStates, v.userScales));
        expect(arbol).not.toContain('form-row');
    });
});

describe('migración desde Tailwind: destino en extend.gridCols', () => {
    const emitidos = leerEmitidos();
    const mapa = construirMapa({
        vigentes: vigentesDe(emitidos.todos, emitidos.aliases),
        esc: escalasDe({ gridMins: Object.keys(userGridMins) }),
        familias: Object.keys(buildVocabularyColors(userColors, userStates)),
    });
    const traducir = crearTraductorTailwind({ mapa });
    const motivo = (c: string, lang: 'es' | 'en') => textoMotivo((traducir(c) as NoConvertida).motivo, lang);

    it('plantillaGridCols pasa los _ a espacios y reconoce las palabras', () => {
        expect(plantillaGridCols('grid-cols-[minmax(0,2fr)_7rem_7rem]')).toEqual({ value: 'minmax(0,2fr) 7rem 7rem' });
        expect(plantillaGridCols('grid-cols-subgrid')).toEqual({ value: 'subgrid', name: 'subgrid' });
        expect(plantillaGridCols('grid-cols-none')).toEqual({ value: 'none', name: 'none' });
        expect(plantillaGridCols('grid-cols-3')).toBeUndefined();
    });
    it('grid-cols-[…] propone la entrada exacta', () => {
        expect(motivo('grid-cols-[minmax(0,2fr)_7rem_7rem]', 'es')).toContain("extend.gridCols` (`{ '<nombre>': 'minmax(0,2fr) 7rem 7rem' }`)");
        expect(motivo('md:grid-cols-[1fr_2fr]', 'en')).toContain("`{ '<name>': '1fr 2fr' }`");
    });
    it('subgrid y none sugieren declararlas con su mismo nombre', () => {
        expect(motivo('grid-cols-subgrid', 'es')).toContain("`{ 'subgrid': 'subgrid' }`) y se usa como `grid-cols-subgrid`");
        expect(motivo('grid-cols-none', 'en')).toContain("`{ 'none': 'none' }`) and use it as `grid-cols-none`");
    });
    it('la tabla de equivalencias ya no nombra taisho.user.ts', () => {
        expect(JSON.stringify(mapa.sinEquivalente)).not.toContain('taisho.user.ts');
    });
    it('taisho check propone lo mismo ante la forma de Tailwind sin declarar, y la declarada es válida', () => {
        const config = conExtend({ subgrid: 'subgrid' });
        const html = '<div class="ts grid grid-cols-[minmax(0,2fr)_7rem_7rem] grid-cols-none grid-cols-subgrid"></div>';
        const avisos = avisosDeCheck([{ file: 'a.html', content: html }], config);
        expect(avisos.map((a) => a.code)).toEqual(['grid-cols-undeclared', 'grid-cols-undeclared']);
        expect(warningLine(avisos[0], 'es')).toContain("{ '<nombre>': 'minmax(0,2fr) 7rem 7rem' }");
        expect(warningLine(avisos[1], 'en')).toContain("{ 'none': 'none' }");
    });
});

describe('has-template: el modificador del grid-container que lee la plantilla', () => {
    const css = compile(repo, [{ file: 'a.html', content: '<div class="ts grid-container has-template"></div>' }], { onDemand: true }).css;
    it('lee --ts-grid-template y, desde cada pantalla, la suya con respaldo en la de abajo', () => {
        expect(css).toContain('grid-template-columns: var(--ts-grid-template)');
        expect(css).toContain('var(--ts-grid-template-sm, var(--ts-grid-template))');
        expect(css).toContain('var(--ts-grid-template-md, var(--ts-grid-template-sm, var(--ts-grid-template)))');
        expect(css).toContain('var(--ts-grid-template-lg, var(--ts-grid-template-md, var(--ts-grid-template-sm, var(--ts-grid-template))))');
    });
    it('cada pantalla va en su @media con el ancho del tema', () => {
        for (const px of ['640px', '768px', '1024px']) expect(css).toContain(`@media (width >= ${px})`);
    });
});

describe('has-template: los atributos data-ts-template[-sm|-md|-lg] por nombre declarado', () => {
    const config = conExtend({ 'form-row': FILA, sidebar: '16rem 1fr' });
    const html = '<div class="ts grid-container has-template" data-ts-template-md="form-row"></div>';
    const demanda = compile(config, [{ file: 'a.html', content: html }], { onDemand: true }).css;
    const completo = compile(config, [], {}).css;

    it('por cada nombre, una regla por pantalla que escribe la variable con el token del tema', () => {
        for (const [sufijo, variable] of [['', '--ts-grid-template'], ['-sm', '--ts-grid-template-sm'], ['-md', '--ts-grid-template-md'], ['-lg', '--ts-grid-template-lg']]) {
            expect(completo).toContain(`[data-ts-template${sufijo}="form-row"] { ${variable}: var(--ts-grid-cols-form-row); }`);
            expect(completo).toContain(`[data-ts-template${sufijo}="sidebar"] { ${variable}: var(--ts-grid-cols-sidebar); }`);
        }
    });
    it('a demanda sólo entran los nombres que el código escribe', () => {
        expect(demanda).toContain('[data-ts-template-md="form-row"]');
        expect(demanda).not.toContain('sidebar');
    });
    it('el safelist grid-cols-* pide todos los nombres, para los que llegan armados en runtime', () => {
        const css = compile({ ...config, safelist: ['grid-cols-*'] }, [{ file: 'a.html', content: '<div class="ts grid-container has-template"></div>' }], { onDemand: true }).css;
        expect(css).toContain('[data-ts-template-md="form-row"]');
        expect(css).toContain('[data-ts-template-lg="sidebar"]');
    });
    it('usar la clase grid-cols-<nombre> también trae las reglas de atributo de ese nombre', () => {
        const css = compile(config, [{ file: 'a.html', content: '<div class="ts grid-container has-template grid-cols-sidebar"></div>' }], { onDemand: true }).css;
        expect(css).toContain('[data-ts-template="sidebar"]');
        expect(css).not.toContain('"form-row"');
    });
    it('sin nombres declarados no hay reglas de atributo', () => {
        expect(compile(repo, [], {}).css).not.toContain('[data-ts-template');
    });
    it('has-template corta la herencia de las variables y los atributos las escriben después', () => {
        const regla = completo.indexOf('--ts-grid-template: initial');
        expect(regla).toBeGreaterThan(-1);
        expect(completo.indexOf('[data-ts-template="form-row"]')).toBeGreaterThan(regla);
    });
});

describe('has-template con is-container-query y con cantidades', () => {
    const config = conExtend({ 'form-row': FILA });
    const completo = compile(config, [], {}).css;
    const demanda = (html: string) => compile(config, [{ file: 'a.html', content: html }], { onDemand: true }).css;

    const usado = demanda('<div class="ts grid-container has-template is-container-query" data-ts-template-md="form-row"></div>');
    it('en contenedor, cada pantalla va en su @container con los anchos @sm, @md y @lg', () => {
        for (const px of ['640px', '768px', '1024px']) expect(completo).toContain(`@container (width >= ${px})`);
        expect(usado).toContain('@container (width >= 640px) { &.has-template.is-container-query { grid-template-columns: var(--ts-grid-template-sm, var(--ts-grid-template)); } }');
    });
    it('las @media de la ventana no valen con is-container-query', () => {
        expect(usado).toContain('@media (width >= 640px) { &.has-template:not(.is-container-query) {');
    });
    it('una cantidad en el atributo (1 a 12) arma repeat(N, minmax(0, 1fr)) para un cols que mezcla números y nombres', () => {
        for (const sufijo of ['', '-sm', '-md', '-lg']) expect(completo).toContain(`[data-ts-template${sufijo}="3"] { --ts-grid-template${sufijo}: repeat(3, minmax(0, 1fr)); }`);
        expect(completo).toContain('[data-ts-template="12"]');
    });
    it('a demanda las cantidades entran sólo si el proyecto escribe algún nombre y esa cantidad', () => {
        const mezcla = demanda("<Grid cols={{ base: 1, md: 'form-row' }}></Grid><div class=\"ts grid-container\"></div>");
        expect(mezcla).toContain('[data-ts-template="1"]');
        expect(mezcla).toContain('[data-ts-template-md="1"]');
        expect(mezcla).not.toContain('[data-ts-template="3"]');
        expect(mezcla).not.toContain('[data-ts-template="12"]');
        expect(demanda('<div class="ts grid-container has-template" data-ts-template-md="form-row"></div>')).not.toContain('="1"]');
        expect(demanda('<div class="ts grid-container grid-cols-3"></div>')).not.toContain('data-ts-template');
    });
    it('el peso de un proyecto que no mezcla números no paga las 48 reglas de cantidades', () => {
        const css = demanda('<div class="ts grid-container has-template" data-ts-template-md="form-row"></div>');
        expect(css.match(/\[data-ts-template[^\]]*="\d+"\]/g) ?? []).toEqual([]);
    });
    it('sin nombres declarados no salen ni las cantidades', () => {
        expect(compile(repo, [], {}).css).not.toContain('[data-ts-template');
    });
});
