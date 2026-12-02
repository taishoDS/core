// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { compile } from './compile';
import { buildRepoConfig } from '../config/pipeline';
import { validarAtomico, escalasDe } from './naming-table';

const config = buildRepoConfig();
const aDemanda = (html: string) => compile(config, [{ file: 'a.html', content: html }], { onDemand: true }).css;
const familias = ['gray', 'brand', 'accent', 'success', 'warning', 'info', 'danger', 'background'];
const esc = escalasDe();

describe('gradientes, estilo de borde y giro a demanda', () => {
	it('quien no los usa no paga ni las reglas ni el @property', () => {
		const css = aDemanda('<div class="ts flex p-base"></div>');
		for (const rastro of ['--ts-gradient', '--ts-bs:', '@property --ts-bs', 'bg-linear-to', 'border-dashed', 'rotate-45']) expect(css, rastro).not.toContain(rastro);
	});

	it('el gradiente trae sus reglas y registra sus variables sin que hereden', () => {
		const css = aDemanda('<div class="ts bg-linear-to-e from-gray-500 via-brand-500 to-transparent"></div>');
		expect(css).toContain('.bg-linear-to-e');
		expect(css).toMatch(/\.from-gray-500 \{[^}]*--ts-gradient-from: var\(--color-gray-500\)/);
		expect(css).toMatch(/\.to-transparent \{[^}]*--ts-gradient-to: transparent/);
		for (const v of ['--ts-gradient-from', '--ts-gradient-via', '--ts-gradient-to']) expect(css).toContain(`@property ${v} { syntax: '*'; inherits: false; }`);
		expect(css).toMatch(/:dir\(rtl\)\) \{ --ts-gradient-dir: to left; \}/);
		expect(css).not.toContain('@property --ts-bs');
	});

	it('border-dashed gana al trazo y al ancho en cualquier orden, porque los bordes leen la variable', () => {
		const a = aDemanda('<div class="ts border-b-2-gray-1000 border-dashed"></div>');
		const b = aDemanda('<div class="ts border-dashed border-b-2-gray-1000"></div>');
		expect(a).toContain(`@property --ts-bs { syntax: '*'; inherits: false; }`);
		expect(a).toMatch(/\.border-dashed \{[^}]*--ts-bs: dashed;/);
		expect(a).toMatch(/\.border-b-2-gray-1000 \{[^}]*border-bottom: var\(--ts-border-width-2\) var\(--ts-bs, solid\) var\(--color-gray-1000\)/);
		expect(a).not.toMatch(/\.border-dashed \{[^}]*border-style/);
		expect(b).toBe(a);
	});

	const registrada = (css: string, v: string) => css.split(`@property ${v} {`).length - 1;

	it('el registro sale aunque la variable la declare un componente o una variante, y una sola vez', () => {
		const zona = aDemanda('<div class="ts file-upload-zone"></div>');
		expect(registrada(zona, '--ts-bs')).toBe(1);
		const hover = aDemanda('<div class="ts hover:border-dashed border-2 border-gray-300"></div>');
		expect(hover).toContain('hover');
		expect(registrada(hover, '--ts-bs')).toBe(1);
		const hoverDegradado = aDemanda('<div class="ts bg-linear-to-b hover:from-brand-500"></div>');
		expect(registrada(hoverDegradado, '--ts-gradient-from')).toBe(1);
		const repetido = aDemanda('<div class="ts border-dashed file-upload-zone hover:border-dotted"></div>');
		expect(registrada(repetido, '--ts-bs')).toBe(1);
	});

	it('border-separator, el hr del reset y los divide responden al estilo; el de los divide es del contenedor y no baja a un divide anidado', () => {
		const css = aDemanda('<div class="ts divide-y divide-dashed border-separator"></div><div class="ts divide-x divide-dotted"></div><hr class="ts border-dashed">');
		expect(css).toMatch(/\.border-separator \{[^}]*var\(--ts-bs, solid\)/);
		expect(css).toMatch(/hr \{[^}]*var\(--ts-bs, solid\)/);
		expect(css).toMatch(/\.divide-dashed \{[^}]*&:where\(\.ts\)\.divide-y > \* \+ \* \{ border-top-style: dashed;/);
		expect(css).toMatch(/\.divide-dashed \{[^\n]*&:where\(\.ts\)\.divide-x > \* \+ \* \{ border-inline-start-style: dashed;/);
		expect(css).not.toContain('--ts-divide');
		// el estilo se pide con las dos clases en el mismo elemento y sólo alcanza a sus hijos directos: un `divide-y` anidado queda sólido
		expect(css).not.toMatch(/\.divide-dashed[^{]*> \* > /);
	});

	it('rotate emite la propiedad suelta `rotate`, que se suma a scale y translate en vez de pisarlos', () => {
		const css = aDemanda('<div class="ts rotate-45 rotate-neg-90 rotate-var scale-95"></div>');
		expect(css).toMatch(/\.rotate-45 \{[^}]*rotate: 45deg;/);
		expect(css).toMatch(/\.rotate-neg-90 \{[^}]*rotate: -90deg;/);
		expect(css).toMatch(/\.rotate-var \{[^}]*rotate: var\(--ts-rotate, 0deg\);/);
		expect(css).not.toMatch(/\.rotate-[^{]*\{[^}]*transform:/);
	});

	it('el Collapsible sigue animando el giro de su ícono (transition-transform incluye rotate)', () => {
		expect(aDemanda('<div class="ts rotate-180 transition-transform"></div>')).toMatch(/\.transition-transform \{[^}]*transition: transform [^;]*, rotate /);
	});
});

describe('nombres de las utilidades nuevas (check:nombres)', () => {
	it.each([
		'ts-bg-linear-to-t', 'ts-bg-linear-to-b', 'ts-bg-linear-to-s', 'ts-bg-linear-to-e',
		'ts-from-gray-500', 'ts-via-brand-400', 'ts-to-transparent', 'ts-from-white', 'ts-to-black',
		'ts-border-solid', 'ts-border-dashed', 'ts-border-dotted',
		'ts-rotate-0', 'ts-rotate-45', 'ts-rotate-90', 'ts-rotate-180', 'ts-rotate-neg-45', 'ts-rotate-neg-90', 'ts-rotate-var',
	])('%s es un nombre vigente', (n) => {
		expect(validarAtomico(n, esc, familias)).toEqual([]);
	});

	it.each(['ts-bg-linear-to-x', 'ts-from-nada-500', 'ts-border-wavy', 'ts-rotate-nope', 'ts-from-neg-gray-500'])('%s no lo es', (n) => {
		expect(validarAtomico(n, esc, familias)).not.toEqual([]);
	});
});
