// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// El módulo de la paleta llega cuando el test lo suelta: así se aprieta el atajo mientras se descarga.
const puerta = vi.hoisted(() => {
	let soltar!: () => void;
	const abierta = new Promise<void>((r) => (soltar = r));
	return { abierta, soltar: () => soltar() };
});
vi.mock('./pesados/command-palette', async (original) => {
	await puerta.abierta;
	return original();
});

import * as base from './base';
import { m } from './registro';

const CATALOGOS = path.resolve(__dirname, '../../core-datos/html');
const html = fs.readFileSync(path.join(CATALOGOS, 'command-palette.html'), 'utf8');
const esperar = (condicion: () => unknown) => vi.waitFor(() => expect(condicion()).toBeTruthy(), { timeout: 15_000 });

/** Un keydown real que burbujea desde el body; devuelve el evento para mirar `defaultPrevented`. */
function tecla(key: string, extra: KeyboardEventInit = { metaKey: true }): KeyboardEvent {
	const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra });
	document.body.dispatchEvent(e);
	return e;
}

const abiertas = () => [...document.querySelectorAll<HTMLDialogElement>('dialog[data-ts-command-dialog]')].filter((d) => d.hasAttribute('open'));

beforeEach(() => {
	HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.setAttribute('open', ''); };
	HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.removeAttribute('open'); };
});

describe('el atajo de la paleta que llega mientras su módulo se descarga', () => {
	it('no se pierde: preventDefault al apretar, una sola apertura al llegar el módulo; lo ya atendido, el atajo apagado y otras teclas no se guardan', async () => {
		document.body.innerHTML = html;
		// Una paleta con el atajo apagado, que no debe reaccionar a nada.
		const apagada = document.querySelector<HTMLElement>('[data-ts-command-palette]')!.cloneNode(true) as HTMLElement;
		apagada.setAttribute('data-ts-shortcut', '');
		apagada.id = 'apagada';
		document.body.append(apagada);
		const pendiente = base.init(document);
		expect(m.commandPalette).toBeUndefined();

		// Otro ya atendió la tecla: no se guarda ni se toca.
		const atendida = new KeyboardEvent('keydown', { key: 'j', metaKey: true, bubbles: true, cancelable: true });
		atendida.preventDefault();
		document.body.dispatchEvent(atendida);
		// Sin modificador, o con Mayús: no es el atajo.
		expect(tecla('k', {}).defaultPrevented).toBe(false);
		expect(tecla('k', { metaKey: true, shiftKey: true }).defaultPrevented).toBe(false);
		// El atajo, dos veces: el navegador no abre lo suyo en ninguna de las dos.
		expect(tecla('k').defaultPrevented).toBe(true);
		expect(tecla('K', { ctrlKey: true }).defaultPrevented).toBe(true);
		expect(abiertas()).toHaveLength(0);

		puerta.soltar();
		await pendiente;
		await esperar(() => abiertas().length);
		const [k] = abiertas();
		expect(k.closest('[data-ts-command-palette]')!.getAttribute('data-ts-shortcut') ?? 'k').toBe('k');
		expect(k.closest('#apagada')).toBeNull();
		// Una sola apertura: dos atajos guardados no la abren y la cierran.
		await new Promise((r) => setTimeout(r, 50));
		expect(abiertas()).toHaveLength(1);
		// La tecla atendida por otro (⌘J) no abrió la paleta del ⌘J.
		expect(abiertas().some((d) => d.closest('[data-ts-shortcut="j"]'))).toBe(false);
	});
});
