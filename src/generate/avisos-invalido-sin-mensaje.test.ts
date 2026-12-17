// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { avisosDeInvalidoSinMensaje } from './avisos-estructura';
import { contratoCore } from '../core-datos/contrato';
import { warningLine } from '../generate-cli/mensajes-avisos';

const avisar = (file: string, content: string) => avisosDeInvalidoSinMensaje([{ file, content }]);

describe('invalid-without-message', () => {
	it('avisa un campo con aria-invalid sin aria-describedby, como warning, con el mensaje es/en', () => {
		const avisos = avisar('x.html', '<input class="ts input" aria-invalid="true">');
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'invalid-without-message', severity: 'warning', code: 'invalid-without-message', params: { element: 'input', attribute: 'aria-invalid' } });
		expect(warningLine(avisos[0], 'es')).toContain('Conviene asociar un mensaje de error con `aria-describedby`');
		expect(warningLine(avisos[0], 'en')).toContain('Associate an error message');
	});

	it('avisa un input con variant-danger sin mensaje', () => {
		const [a] = avisar('x.html', '<input class="ts input variant-danger">');
		expect(a.params).toEqual({ element: 'input', attribute: 'variant-danger' });
	});

	it('avisa si el aria-describedby apunta a un elemento vacío', () => {
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby="e"><p id="e"></p>')).toHaveLength(1);
	});

	it('no avisa con un mensaje con texto, en el campo o en un contenedor (grupo)', () => {
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby="e"><p id="e">Falta el correo</p>')).toEqual([]);
		expect(avisar('x.html', '<div role="group" aria-describedby="e"><input type="checkbox" aria-invalid="true"></div><p id="e"><svg></svg>Elegí una</p>')).toEqual([]);
	});

	it('se calla con un aria-describedby dinámico o a un id de otro archivo, con {error} y con expansión de atributos', () => {
		expect(avisar('x.svelte', '<input aria-invalid="true" aria-describedby={ids}>')).toEqual([]);
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby="otro">')).toEqual([]);
		expect(avisar('x.svelte', '<input aria-invalid="true" aria-describedby="e"><p id="e">{error}</p>')).toEqual([]);
		expect(avisar('x.svelte', '<input aria-invalid="true" {...resto}>')).toEqual([]);
	});

	it('no avisa un botón o una nota con variant-danger, ni un campo sin error', () => {
		expect(avisar('x.html', '<button class="ts button variant-danger">Borrar</button>')).toEqual([]);
		expect(avisar('x.html', '<input class="ts input" aria-invalid="false">')).toEqual([]);
	});

	it('un aria-describedby vacío o sin valor no cuenta como mensaje', () => {
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby="">')).toHaveLength(1);
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby>')).toHaveLength(1);
	});

	it('sólo cuenta el grupo que contiene al campo (fieldset, role="group", role="radiogroup"), no cualquier ancestro', () => {
		const msg = '<p id="e">Elegí una</p>';
		expect(avisar('x.html', `<form aria-describedby="e"><input aria-invalid="true">${msg}</form>`)).toHaveLength(1);
		expect(avisar('x.html', `<div aria-describedby="e"><input aria-invalid="true"></div>${msg}`)).toHaveLength(1);
		expect(avisar('x.html', `<fieldset aria-describedby="e"><input aria-invalid="true"></fieldset>${msg}`)).toEqual([]);
		expect(avisar('x.html', `<div role="group" aria-describedby="e"><input aria-invalid="true"></div>${msg}`)).toEqual([]);
		expect(avisar('x.html', `<div role="radiogroup" aria-describedby="e"><input aria-invalid="true"></div>${msg}`)).toEqual([]);
	});

	it('un mensaje con hidden no cuenta', () => {
		expect(avisar('x.html', '<input aria-invalid="true" aria-describedby="e"><p id="e" hidden>Falta</p>')).toHaveLength(1);
	});

	it('aria-errormessage es una asociación válida', () => {
		expect(avisar('x.html', '<input aria-invalid="true" aria-errormessage="e"><p id="e">Falta el correo</p>')).toEqual([]);
		expect(avisar('x.html', '<input aria-invalid="true" aria-errormessage="e"><p id="e"></p>')).toHaveLength(1);
	});

	it('incluye el disparador del Core con variant-danger (Select; el Combobox es un input y el DatePicker ya no lleva Select)', () => {
		for (const c of ['select']) expect(contratoCore[c].atributos).toContain('data-ts-listbox-trigger');
		const [a] = avisar('x.html', '<button class="ts field-box-trigger variant-danger" data-ts-listbox-trigger></button>');
		expect(a.params).toEqual({ element: 'button', attribute: 'variant-danger' });
		expect(avisar('x.html', '<button class="ts field-box-trigger variant-danger" data-ts-listbox-trigger aria-describedby="e"></button><p id="e">Falta</p>')).toEqual([]);
	});
});
