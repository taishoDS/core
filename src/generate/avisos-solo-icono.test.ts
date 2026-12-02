// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { avisosDeSoloIcono } from './avisos-estructura';
import { warningLine } from '../generate-cli/mensajes-avisos';

const avisar = (file: string, content: string) => avisosDeSoloIcono([{ file, content }]);
const grupo = (atributos: string, opcion: string) =>
	`<div class="ts toggle-group" role="group" ${atributos} data-ts-toggle-group>${opcion}</div>`;
const opcion = (extra = '') =>
	`<button type="button" class="ts button size-sm variant-secondary shape-square is-icon-only" data-ts-toggle-group-item data-ts-value="bold" aria-pressed="false" ${extra}><svg aria-hidden="true"></svg></button>`;

describe('icon-only-without-label', () => {
	it('avisa una opción de ToggleGroup de sólo ícono sin nombre, como warning', () => {
		const avisos = avisar('x.html', grupo('aria-label="Formato"', opcion()));
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'icon-only-without-label', severity: 'warning', code: 'icon-only-without-label', params: { element: 'button' } });
		expect(warningLine(avisos[0], 'es')).toContain('aria-label');
		expect(warningLine(avisos[0], 'en')).toContain('screen reader');
	});

	it('con sólo title, avisa con el mensaje que lo dice', () => {
		const [aviso] = avisar('x.html', '<button class="ts button is-icon-only" title="Negrita"><svg></svg></button>');
		expect(aviso.params).toEqual({ element: 'button', title: true });
		expect(warningLine(aviso, 'es')).toContain('sólo tiene `title`');
		expect(warningLine(aviso, 'es')).toContain('Conviene `aria-label`');
		expect(warningLine(aviso, 'en')).toContain('only a `title`');
	});

	it('los mensajes en español van en forma impersonal', () => {
		const [sin] = avisar('x.html', '<button class="ts button is-icon-only"><svg></svg></button>');
		const [grupo] = avisar('x.html', '<div data-ts-toggle-group></div>');
		for (const a of [sin, grupo]) expect(warningLine(a, 'es')).toContain('Conviene sumar');
	});

	it('avisa cualquier botón de sólo ícono, también fuera de un ToggleGroup', () => {
		expect(avisar('x.html', '<button class="ts button shape-square is-icon-only"><svg></svg></button>')).toHaveLength(1);
		expect(avisar('x.svelte', '<a href="/" class="ts button is-icon-only"><svg></svg></a>')[0].rule).toBe('icon-only-without-label');
	});

	it('no avisa con aria-label, con aria-labelledby, con una expansión de atributos ni un botón con texto', () => {
		expect(avisar('x.html', grupo('aria-label="Formato"', opcion('aria-label="Negrita" title="Negrita"')))).toEqual([]);
		expect(avisar('x.html', grupo('aria-label="Formato"', opcion('aria-labelledby="rotulo"')))).toEqual([]);
		expect(avisar('x.svelte', grupo('aria-label="Formato"', opcion('{...resto}')))).toEqual([]);
		expect(avisar('x.html', '<button class="ts button variant-secondary">Listo</button>')).toEqual([]);
	});
});

describe('group-without-label', () => {
	const conTexto = '<button class="ts button" data-ts-toggle-group-item data-ts-value="a" aria-pressed="false">Listo</button>';

	it('avisa un ToggleGroup sin nombre, como warning', () => {
		const avisos = avisar('x.html', grupo('', conTexto));
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'group-without-label', severity: 'warning', code: 'group-without-label', params: { element: 'div' } });
		expect(warningLine(avisos[0], 'es')).toContain('aria-label');
		expect(warningLine(avisos[0], 'en')).toContain('screen reader');
	});

	it('no avisa con aria-label, aria-labelledby ni una expansión de atributos', () => {
		expect(avisar('x.html', grupo('aria-label="Entorno"', conTexto))).toEqual([]);
		expect(avisar('x.html', grupo('aria-labelledby="t"', conTexto))).toEqual([]);
		expect(avisar('x.svelte', grupo('{...rest}', conTexto))).toEqual([]);
	});

	it('las piezas del grupo (data-ts-toggle-group-item, -value) no cuentan como raíz', () => {
		expect(avisar('x.html', `<div aria-label="E" data-ts-toggle-group>${conTexto}<input type="hidden" data-ts-toggle-group-value></div>`)).toEqual([]);
	});
});

describe('carousel-without-label y carousel-label-redundant', () => {
	const carrusel = (atributos: string) => `<section class="ts carousel" aria-roledescription="carousel" ${atributos} data-ts-carousel><div data-ts-carousel-track></div></section>`;

	it('avisa un Carousel sin nombre, como warning', () => {
		const avisos = avisar('x.html', carrusel(''));
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'carousel-without-label', severity: 'warning', params: { element: 'section' } });
		expect(warningLine(avisos[0], 'es')).toContain('aria-label');
		expect(warningLine(avisos[0], 'en')).toContain('screen reader');
	});

	it('avisa un nombre que dice «carrusel»; no avisa un nombre que dice qué muestra', () => {
		const [a] = avisar('x.html', carrusel('aria-label="Carrusel de novedades"'));
		expect(a).toMatchObject({ rule: 'carousel-label-redundant', params: { label: 'Carrusel de novedades' } });
		expect(warningLine(a, 'en')).toContain('heard twice');
		expect(avisar('x.html', carrusel('aria-label="Novedades"'))).toEqual([]);
		expect(avisar('x.html', carrusel('aria-labelledby="t"'))).toEqual([]);
		expect(avisar('x.svelte', carrusel('{...rest}'))).toEqual([]);
	});
});
