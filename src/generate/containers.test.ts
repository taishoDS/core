// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { compile } from './compile';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { ConfigError } from './errores-config';
import { configErrorLine } from './mensajes-errores';
import { buildRepoConfig } from '../config/pipeline';
import { containers, screens, sizing } from '../config/scales';
import { tablaPrefijos } from './variantes';

const repo = buildRepoConfig();
const conExtend = (extend: TaishoConfig['extend']): TaishoConfig => ({ ...repo, extend });
const errores = (config: TaishoConfig) => {
    try { deriveThemeVocabulary(config); } catch (e) { if (e instanceof ConfigError) return e.errors; throw e; }
    return [];
};

describe('los cortes de contenedor de fábrica (en px, derivados de las escalas)', () => {
    it('son siete y valen lo que dice la tabla', () => {
        expect(containers).toEqual({ '3xs': '256px', '2xs': '384px', 'xs': '512px', 'sm': '640px', 'md': '768px', 'lg': '1024px', 'xl': '1280px' });
    });
    it('salen de la escala de tamaños y de los screens, no son números sueltos', () => {
        expect(parseFloat(containers['3xs'])).toBe(sizing['256'] * 1);
        expect(parseFloat(containers['2xs'])).toBe(sizing['256'] * 1.5);
        expect(parseFloat(containers.xs)).toBe(sizing['256'] * 2);
        expect(parseFloat(containers['2xs'])).toBe(sizing['192'] * 2);
        for (const k of ['sm', 'md', 'lg', 'xl']) expect(containers[k]).toBe(screens[k]);
    });
    it('cada variante @<nombre>: se emite en px', () => {
        const tabla = tablaPrefijos(screens, containers);
        for (const [k, px] of Object.entries(containers)) expect(tabla.get(`@${k}:`)).toEqual({ valor: px, tipo: 'container' });
        for (const viejo of ['@2xl:', '@3xl:', '@4xl:', '@5xl:', '@6xl:', '@7xl:']) expect(tabla.has(viejo), viejo).toBe(false);
    });
    it('a demanda, @md: es @container (width >= 768px) y @2xs: es 384px', () => {
        const css = compile(repo, [{ file: 'a.html', content: '<div class="ts cq"><p class="@md:flex @2xs:hidden @3xs:block @xs:p-base"></p></div>' }], { onDemand: true }).css;
        for (const px of ['768px', '384px', '256px', '512px']) expect(css).toContain(`@container (width >= ${px})`);
        expect(css).not.toContain('rem)');
    });
});

describe('extend.containers: la misma validación que extend.screens', () => {
    it('suma un corte más chico (4xs) y uno más grande (2xl), con su variante', () => {
        const config = conExtend({ containers: { '4xs': '200px', '2xl': '1536px' } });
        const css = compile(config, [{ file: 'a.html', content: '<p class="@4xs:flex @2xl:hidden"></p>' }], { onDemand: true }).css;
        expect(css).toContain('@container (width >= 200px)');
        expect(css).toContain('@container (width >= 1536px)');
        expect(deriveThemeVocabulary(config).userScales.containers['2xl']).toBe('1536px');
    });
    it('un corte de fábrica no se pisa: container-exists, con la explicación', () => {
        const e = errores(conExtend({ containers: { md: '800px', xs: '500px' } }));
        expect(e.map((x) => [x.path, x.code])).toEqual([['extend.containers.md', 'container-exists'], ['extend.containers.xs', 'container-exists']]);
        expect(configErrorLine(e[0], 'es')).toContain('es fijo');
        expect(configErrorLine(e[0], 'en')).toContain('is fixed');
        // no promete un ancho intermedio: extend.containers sólo admite nombres 4xs…9xs y 2xl…9xl
        expect(configErrorLine(e[0], 'es')).toContain('un ancho intermedio no se puede agregar');
        expect(configErrorLine(e[0], 'en')).toContain("an in-between width can't be added");
    });
    it.each([
        [{ medio: '900px' }, 'container-name-invalid'],
        [{ '4xs': '24rem' }, 'container-value-invalid'],
        [{ '4xs': '300px' }, 'container-below-min'],
        [{ '2xl': '1200px' }, 'container-above-max'],
        [{ '4xs': '200px', '5xs': '220px' }, 'container-order'],
    ])('%j da %s', (propios, code) => {
        const e = errores(conExtend({ containers: propios }));
        expect(e.at(-1)?.code).toBe(code);
        expect(configErrorLine(e.at(-1)!, 'en').length).toBeGreaterThan(10);
    });
    it('un ancho repetido de otro corte es container-repeated', () => {
        expect(errores(conExtend({ containers: { '4xs': '200px', '5xs': '200px' } })).map((x) => x.code)).toEqual(['container-repeated']);
    });
    it('themes.<tema>.containers no existe: un tema no cambia los cortes', () => {
        const config: TaishoConfig = { ...repo, themes: { ...repo.themes, mio: { colors: { brand: '#3b82f6' }, containers: { md: '800px' } } as never } };
        expect(errores(config).map((x) => [x.path, x.code])).toEqual([['themes.mio.containers', 'theme-key-unknown']]);
    });
    it('no hay token --ts-container-*', () => {
        const css = compile(conExtend({ containers: { '2xl': '1536px' } }), [], {}).css;
        expect(css).not.toContain('--ts-container-');
    });
});

describe('un prefijo de contenedor que se quitó: el aviso propone el que vale lo mismo', () => {
    const avisos = compile(repo, [{ file: 'a.html', content: '<div class="ts cq"><p class="@2xl:flex @3xl:flex @4xl:flex @5xl:flex @6xl:flex @7xl:flex"></p></div>' }], { onDemand: true }).warnings;
    const sugerida = (prefijo: string) => {
        const a = avisos.find((w) => w.code === 'unknown-prefix' && w.params.prefix === prefijo);
        return a && a.code === 'unknown-prefix' ? a.params.suggestion : 'sin aviso';
    };
    it('@3xl → @md, @5xl → @lg y @7xl → @xl (mismo ancho)', () => {
        expect(sugerida('@3xl:')).toBe('@md:');
        expect(sugerida('@5xl:')).toBe('@lg:');
        expect(sugerida('@7xl:')).toBe('@xl:');
    });
    it('@2xl, @4xl y @6xl no tienen par: avisan sin proponer un vecino de otro ancho', () => {
        for (const p of ['@2xl:', '@4xl:', '@6xl:']) expect(sugerida(p), p).toBeUndefined();
    });
    it('con extend.containers un @2xl propio ya existe y no avisa', () => {
        const w = compile(conExtend({ containers: { '2xl': '1536px' } }), [{ file: 'a.html', content: '<p class="@2xl:flex"></p>' }], { onDemand: true }).warnings;
        expect(w.filter((x) => x.code === 'unknown-prefix')).toEqual([]);
    });
});
