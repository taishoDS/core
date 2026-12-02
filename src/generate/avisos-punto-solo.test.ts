// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { avisosDePuntoSolo, avisosDeScrollAreaSinNombre } from './avisos-estructura';
import { warningLine } from '../generate-cli/mensajes-avisos';

const avisar = (file: string, content: string) => avisosDePuntoSolo([{ file, content }]);

describe('dot-only-without-label', () => {
	it('avisa una insignia de sólo un punto sin nombre, como warning', () => {
		const html = '<span class="ts badge variant-success is-dot-only"><span data-badge-dot aria-hidden="true"></span></span>';
		const avisos = avisar('x.html', html);
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'dot-only-without-label', severity: 'warning', code: 'dot-only-without-label', params: { element: 'span' } });
		expect(warningLine(avisos[0], 'es')).toContain('aria-label');
		expect(warningLine(avisos[0], 'en')).toContain('screen reader');
	});

	it('no avisa con aria-label ni con aria-labelledby', () => {
		expect(avisar('x.html', '<span class="ts badge is-dot-only" role="img" aria-label="Listo" title="Listo"></span>')).toEqual([]);
		expect(avisar('x.html', '<a href="#" class="ts badge is-dot-only" aria-labelledby="estado"></a>')).toEqual([]);
	});

	it('no avisa una insignia con texto ni una expansión de atributos', () => {
		expect(avisar('x.html', '<span class="ts badge">Listo</span>')).toEqual([]);
		expect(avisar('x.svelte', '<span class="ts badge is-dot-only" {...resto}></span>')).toEqual([]);
	});

	it('en un <a>, también', () => {
		expect(avisar('x.html', '<a href="#" class="ts badge is-dot-only"></a>')).toHaveLength(1);
	});
});

describe('scroll-area-without-name', () => {
	const avisarScroll = (file: string, content: string) => avisosDeScrollAreaSinNombre([{ file, content }]);

	it('avisa un ScrollArea sin nombre, como warning', () => {
		const avisos = avisarScroll('x.html', '<div class="ts scroll-area max-h-160" tabindex="0" role="region">Registro</div>');
		expect(avisos).toHaveLength(1);
		expect(avisos[0]).toMatchObject({ rule: 'scroll-area-without-name', severity: 'warning', params: { element: 'div' } });
		expect(warningLine(avisos[0], 'es')).toContain('aria-label');
		expect(warningLine(avisos[0], 'en')).toContain('screen reader');
	});

	it('no avisa con aria-label, aria-labelledby ni una expansión de atributos', () => {
		expect(avisarScroll('x.html', '<div class="ts scroll-area" aria-label="Registro de despliegues"></div>')).toEqual([]);
		expect(avisarScroll('x.html', '<div class="ts scroll-area" aria-labelledby="t"></div>')).toEqual([]);
		expect(avisarScroll('x.svelte', '<div class="ts scroll-area" {...resto}></div>')).toEqual([]);
	});
});
