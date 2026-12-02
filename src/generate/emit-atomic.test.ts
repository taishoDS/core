// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { buildAtomicCSS } from './emit-atomic';
import { buildVocabularyColors } from '../config/scales';

describe('buildAtomicCSS — ts-color-*-contrast', () => {
	const colores = buildVocabularyColors({ brand: '#4F46E5' }, {});
	const css = buildAtomicCSS(colores, {});
	const contraste = [...css.matchAll(/@utility (ts-color-([A-Za-z]+)-(\d+)-contrast) /g)];

	it('hay utilidades -contrast de las paletas que definen el token', () => {
		expect(contraste.length).toBeGreaterThan(0);
		expect(css).toContain('@utility ts-color-brand-500-contrast ');
	});
	it('las neutras sin token -contrast (gray, grayAlpha, background, overlay) no emiten utilidades que apunten a una variable inexistente', () => {
		for (const [, , paleta] of contraste) expect(['gray', 'grayAlpha', 'background', 'overlay']).not.toContain(paleta);
	});
	it('toda utilidad -contrast corresponde a un token de su paleta', () => {
		for (const [, , paleta, paso] of contraste) expect(`${paso}-contrast` in colores[paleta]).toBe(true);
	});
});

describe('buildAtomicCSS — sólido de marca', () => {
	const css = buildAtomicCSS(buildVocabularyColors({ brand: '#4F46E5' }, {}), {});
	it('emite fondo y texto del sólido (y sus hover/active) para las familias con -contrast', () => {
		expect(css).toContain('@utility ts-bg-brand-solid { background-color: var(--color-brand-solid); }');
		expect(css).toContain('@utility ts-color-brand-solid-hover-contrast { color: var(--color-brand-solid-hover-contrast); }');
		expect(css).toContain('@utility ts-outline-brand-solid ');
	});
	it('las neutras no tienen sólido', () => {
		expect(css).not.toMatch(/ts-bg-gray-solid|ts-bg-background-solid/);
	});
	it('el primario es un rol: sólo las siete utilidades -solid, nunca una escala primary-N', () => {
		expect(css).toContain('@utility ts-bg-primary-solid-hover { background-color: var(--color-primary-solid-hover); }');
		expect(css).toContain('@utility ts-color-primary-solid-active-contrast { color: var(--color-primary-solid-active-contrast); }');
		expect(css).toContain('@utility ts-outline-primary-solid ');
		expect(css.match(/@utility ts-\S*primary-solid/g)).toHaveLength(7);
		expect(css).not.toMatch(/ts-\S*primary-\d/);
	});
});

describe('buildAtomicCSS — gradientes, estilo de borde y giro', () => {
	const css = buildAtomicCSS(buildVocabularyColors({ brand: '#4F46E5' }, {}), {});
	const linea = (nombre: string) => css.split('\n').find((l) => l.startsWith(`@utility ${nombre} `)) ?? '';

	it('bg-linear-to-t|b|s|e arman el gradiente con las paradas; s y e se dan vuelta en RTL', () => {
		expect(linea('ts-bg-linear-to-t')).toContain('background-image: linear-gradient(to top, var(--ts-gradient-from, transparent), var(--ts-gradient-to, transparent)); background-image: linear-gradient(to top in oklab, var(--ts-gradient-from, transparent), var(--ts-gradient-via, color-mix(in oklab, var(--ts-gradient-from, transparent), var(--ts-gradient-to, transparent))), var(--ts-gradient-to, transparent));');
		expect(linea('ts-bg-linear-to-b')).toContain('linear-gradient(to bottom,');
		expect(linea('ts-bg-linear-to-s')).toContain('--ts-gradient-dir: to left;');
		expect(linea('ts-bg-linear-to-s')).toContain('&:where(:dir(rtl)) { --ts-gradient-dir: to right; }');
		expect(linea('ts-bg-linear-to-e')).toContain('--ts-gradient-dir: to right;');
		expect(linea('ts-bg-linear-to-e')).toContain('&:where(:dir(rtl)) { --ts-gradient-dir: to left; }');
		for (const d of ['t', 'b', 's', 'e']) expect(linea(`ts-bg-linear-to-${d}`)).toContain('@media (forced-colors: active) { background-image: none; }');
	});
	it('no hay diagonales', () => {
		expect(css).not.toMatch(/ts-bg-linear-to-(tr|tl|br|bl)/);
	});
	it('from, via y to leen sólo tokens y son variables, no un gradiente entero', () => {
		expect(linea('ts-from-brand-500')).toBe('@utility ts-from-brand-500 { --ts-gradient-from: var(--color-brand-500); }');
		expect(linea('ts-to-brand-500')).toBe('@utility ts-to-brand-500 { --ts-gradient-to: var(--color-brand-500); }');
		expect(linea('ts-via-brand-500')).toBe('@utility ts-via-brand-500 { --ts-gradient-via: var(--color-brand-500); }');
		expect(linea('ts-from-transparent')).toContain('--ts-gradient-from: transparent;');
		expect(linea('ts-to-white')).toContain('--ts-gradient-to: var(--color-white);');
		const paradas = css.split('\n').filter((l) => /^@utility ts-(from|via|to)-/.test(l));
		expect(paradas.length).toBeGreaterThan(0);
		for (const l of paradas) expect(l).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|oklch\(/i);
	});
	it('border-solid|dashed|dotted fijan una variable que leen todos los bordes, sin importar el orden', () => {
		for (const e of ['solid', 'dashed', 'dotted']) expect(linea(`ts-border-${e}`)).toBe(`@utility ts-border-${e} { --ts-bs: ${e}; }`);
		for (const n of ['ts-border-2', 'ts-border-brand-500', 'ts-border-t-brand-500', 'ts-border-s-brand-500', 'ts-border-b-2-gray-1000', 'ts-border-transparent'])
			expect(linea(n), n).toContain('var(--ts-bs, solid)');
		const fijos = css.split('\n').filter((l) => /^@utility ts-border-/.test(l) && / solid /.test(l) && !l.startsWith('@utility ts-border-separator '));
		expect(fijos).toEqual([]);
	});
	it('rotate usa la propiedad `rotate`, con los pasos cerrados y el valor del autor', () => {
		const esperado: Record<string, string> = { 0: '0deg', 45: '45deg', 90: '90deg', 180: '180deg', 'neg-45': '-45deg', 'neg-90': '-90deg' };
		for (const [k, v] of Object.entries(esperado)) expect(linea(`ts-rotate-${k}`)).toBe(`@utility ts-rotate-${k} { rotate: ${v}; }`);
		expect(linea('ts-rotate-var')).toBe('@utility ts-rotate-var { rotate: var(--ts-rotate, 0deg); }');
		expect(css).not.toMatch(/@utility ts-rotate[^{]*\{ transform/);
	});
	it('transition-transform y transition-all también animan `rotate`', () => {
		expect(linea('ts-transition-transform')).toContain('rotate var(--ts-duration-instant)');
		expect(linea('ts-transition-all')).toContain('rotate var(--ts-duration-instant)');
	});
});
