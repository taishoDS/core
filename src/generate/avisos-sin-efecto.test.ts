// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { avisosDeClasesSinEfecto } from './avisos-estructura';
import { warningLine } from '../generate-cli/mensajes-avisos';

const avisar = (content: string, file = 'x.html') => avisosDeClasesSinEfecto([{ file, content }]);
const razones = (content: string) => avisar(content).map((a) => (a.code === 'class-without-effect' ? `${a.params.class}:${a.params.reason}` : ''));

describe('class-without-effect', () => {
	it('avisa las paradas de un gradiente sin su dirección', () => {
		expect(razones('<div class="ts from-brand-500 to-transparent"></div>')).toEqual(['from-brand-500:gradient']);
		expect(razones('<div class="ts via-gray-300"></div>')).toEqual(['via-gray-300:gradient']);
	});
	it('no avisa con la dirección, en cualquier orden o con variante', () => {
		expect(razones('<div class="ts from-brand-500 bg-linear-to-b"></div>')).toEqual([]);
		expect(razones('<div class="ts hover:from-brand-500 md:bg-linear-to-e"></div>')).toEqual([]);
	});
	it('avisa el estilo de borde sin un borde en el mismo elemento', () => {
		expect(razones('<div class="ts border-dashed p-base"></div>')).toEqual(['border-dashed:border']);
		expect(razones('<div class="ts border-dotted"></div>')).toEqual(['border-dotted:border']);
	});
	it.each(['border-2', 'border-gray-300', 'border-b-gray-300', 'border-b-2-gray-1000', 'border-t-2', 'border-separator', 'border-transparent'])('no avisa con %s', (b) => {
		expect(razones(`<div class="ts border-dashed ${b}"></div>`)).toEqual([]);
	});
	it('border-dashed sobre un divide-x|y avisa que no lo lee y propone divide-dashed', () => {
		const [a] = avisar('<ul class="ts divide-y border-dashed"></ul>');
		expect(a).toMatchObject({ rule: 'class-without-effect', severity: 'warning', params: { class: 'border-dashed', reason: 'divide-style' } });
		expect(warningLine(a, 'es')).toContain('divide-dashed');
		expect(warningLine(a, 'en')).toContain('divide-dashed');
	});
	it('divide-dashed sin divide-x|y avisa; con él, no', () => {
		expect(razones('<ul class="ts divide-dashed"></ul>')).toEqual(['divide-dashed:divide']);
		expect(razones('<ul class="ts divide-y divide-dashed"></ul>')).toEqual([]);
	});
	it('no avisa border-dashed sobre un hr (el reset le da el borde)', () => {
		expect(razones('<hr class="ts border-dashed">')).toEqual([]);
		expect(razones('<hr class="ts border-dotted border-gray-400">')).toEqual([]);
	});
	it('no repite el aviso cuando la dirección ya está mal escrita (unknown-class la avisa)', () => {
		expect(razones('<div class="ts bg-linear-to-r from-brand-500"></div>')).toEqual([]);
		expect(razones('<div class="ts bg-gradient-to-r from-brand-500"></div>')).toEqual([]);
	});
	it('calla con una expresión, una expansión o sin la llave ts', () => {
		expect(razones('<div class="ts border-dashed {x}"></div>')).toEqual([]);
		expect(razones('<div class="ts from-brand-500" {...resto}></div>', )).toEqual([]);
		expect(razones('<div class="from-brand-500 border-dashed"></div>')).toEqual([]);
		expect(razones('<div class="ts from-brand-500 ${x}"></div>')).toEqual([]);
	});
});
