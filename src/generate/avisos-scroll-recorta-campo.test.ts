// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { avisosDeScrollQueRecortaCampo } from './avisos-estructura';
import { warningLine } from '../generate-cli/mensajes-avisos';

const avisar = (content: string, file = 'x.svelte') => avisosDeScrollQueRecortaCampo([{ file, content }]);
const campos = '<input class="ts input w-full" /><button class="ts select w-full" data-ts-listbox-trigger></button>';

describe('scroll-clips-field', () => {
	it('avisa el panel de filtros con relleno sólo al final, nombrando el lado que falta', () => {
		const avisos = avisar(`<div class="ts h-full overflow-y-auto pe-base">${campos}</div>`);
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'scroll-clips-field', severity: 'warning', params: { element: 'div', side: 'start' } });
		expect(warningLine(avisos[0], 'es')).toContain('`ps-…`');
		expect(warningLine(avisos[0], 'es')).toContain('foco');
		expect(warningLine(avisos[0], 'es')).not.toContain('ScrollArea');
		expect(warningLine(avisos[0], 'en')).not.toContain('ScrollArea');
		expect(warningLine(avisos[0], 'en')).toContain('focus ring');
	});

	it('avisa sin relleno a ningún lado y con un variante de prefijo', () => {
		expect(avisar(`<div class="ts overflow-hidden">${campos}</div>`)[0].params).toMatchObject({ side: 'both' });
		expect(avisar(`<div class="ts md:overflow-x-clip">${campos}</div>`)).toHaveLength(1);
		expect(avisar(`<div class="ts overflow-auto ps-base">${campos}</div>`)[0].params).toMatchObject({ side: 'end' });
	});

	it('no avisa con relleno a los dos lados', () => {
		for (const c of ['px-base', 'p-base', 'ps-base pe-base']) expect(avisar(`<div class="ts overflow-y-auto ${c}">${campos}</div>`)).toEqual([]);
	});

	it('avisa un ts scroll-area (también recorta), y no un scroll sin campos ni un campo fuera del contenedor', () => {
		expect(avisar(`<div class="ts scroll-area">${campos}</div>`)[0].params).toMatchObject({ element: 'div', side: 'both' });
		expect(avisar(`<div class="ts scroll-area px-base">${campos}</div>`)).toEqual([]);
		expect(avisar('<div class="ts overflow-y-auto"><p>Texto</p><input type="checkbox" /></div>')).toEqual([]);
		expect(avisar(`<div class="ts overflow-y-auto"></div>${campos}`)).toEqual([]);
	});

	it('se calla con una expansión de atributos o una expresión en class', () => {
		expect(avisar(`<div class="ts overflow-y-auto" {...resto}>${campos}</div>`)).toEqual([]);
		expect(avisar(`<div class="ts overflow-y-auto {pad}">${campos}</div>`)).toEqual([]);
	});

	it('avisa el caso real con los componentes de Svelte Input y Select', () => {
		const avisos = avisar('<div class="ts h-full overflow-y-auto pe-base">\n\t<Input label="Nombre" />\n\t<Select label="Estado" options={opciones} />\n</div>');
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'scroll-clips-field', params: { element: 'div', side: 'start' } });
		for (const c of ['Combobox', 'DatePicker', 'NumberInput', 'Textarea']) expect(avisar(`<div class="ts overflow-auto"><${c} /></div>`)).toHaveLength(1);
		expect(avisar('<div class="ts overflow-auto"><Card /><Button>Ok</Button></div>')).toEqual([]);
	});

	it('se calla con un relleno en línea en un elemento entre el contenedor y el campo', () => {
		expect(avisar('<div class="ts card overflow-hidden"><div class="ts p-base"><input class="ts input" /></div></div>')).toEqual([]);
		expect(avisar('<div class="ts overflow-hidden"><div class="ts px-base"><Input /></div></div>')).toEqual([]);
		expect(avisar('<div class="ts overflow-hidden pe-base"><div class="ts ps-base"><div><Input /></div></div></div>')).toEqual([]);
		expect(avisar('<div class="ts overflow-hidden"><div class="ts pe-base"><Input /></div></div>')[0].params).toMatchObject({ side: 'start' });
		expect(avisar('<div class="ts overflow-hidden"><div class="ts p-base"></div><Input /></div>')[0].params).toMatchObject({ side: 'both' });
	});

	it('un ts scroll-area entre el contenedor y el campo no cubre el relleno', () => {
		expect(avisar('<div class="ts overflow-hidden"><div class="ts scroll-area"><Input /></div></div>')[0].params).toMatchObject({ side: 'both' });
	});

	it('un valor cero no cuenta como relleno', () => {
		expect(avisar(`<div class="ts overflow-auto px-none">${campos}</div>`)[0].params).toMatchObject({ side: 'both' });
		expect(avisar(`<div class="ts overflow-auto p-none">${campos}</div>`)[0].params).toMatchObject({ side: 'both' });
		expect(avisar(`<div class="ts overflow-auto p-0 pe-base">${campos}</div>`)[0].params).toMatchObject({ side: 'start' });
		expect(avisar(`<div class="ts overflow-auto"><div class="ts px-none"><Input /></div></div>`)[0].params).toMatchObject({ side: 'both' });
	});
});
