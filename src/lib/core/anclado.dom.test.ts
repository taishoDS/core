// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { init } from './index';

type Caja = { left: number; top: number; width: number; height: number };

const HTML = `
<div class="ts menu-root" data-ts-menu id="m">
  <button type="button" class="ts button" data-ts-menu-trigger popovertarget="menu-1" aria-haspopup="menu">Acciones</button>
  <div class="ts menu placement-bottom-start is-anchored" data-ts-menu-panel id="menu-1" role="menu" tabindex="-1" popover="auto">
    <button type="button" role="menuitem" class="ts menu-item" data-ts-value="editar">Editar</button>
  </div>
</div>
<div class="ts popover-root" id="p">
  <button type="button" popovertarget="pop-1" aria-haspopup="dialog" aria-expanded="false">Ver detalle</button>
  <div id="pop-1" popover="auto" class="ts popover placement-bottom-start is-anchored" role="dialog" aria-label="Detalle" tabindex="-1">Plan Pro</div>
</div>
<div class="ts combobox" data-ts-listbox="combobox" data-ts-combobox id="c">
  <div class="ts combobox-control" id="ctl">
    <input id="in" data-ts-listbox-input class="ts combobox-input" role="combobox" aria-expanded="false" aria-controls="lista" />
    <input type="hidden" data-ts-listbox-value />
  </div>
  <div id="lista" role="listbox" data-ts-listbox-panel hidden popover="manual" class="ts combobox-dropdown placement-bottom is-anchored">
    <button type="button" role="option" data-ts-value="ana" class="ts combobox-option">Ana Torres</button>
  </div>
</div>`;

const cajas = new Map<string, Caja>();
const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

function soporte(valor: boolean) {
    vi.stubGlobal('CSS', { supports: () => valor, escape: (s: string) => s });
}

beforeEach(() => {
    document.body.innerHTML = HTML;
    cajas.clear();
    cajas.set('m', { left: 100, top: 100, width: 100, height: 30 });
    cajas.set('menu-1', { left: 0, top: 0, width: 120, height: 80 });
    cajas.set('p', { left: 300, top: 100, width: 100, height: 30 });
    cajas.set('pop-1', { left: 0, top: 0, width: 200, height: 100 });
    cajas.set('ctl', { left: 50, top: 400, width: 240, height: 32 });
    cajas.set('lista', { left: 0, top: 0, width: 240, height: 120 });
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
        const c = cajas.get(this.id) ?? { left: 0, top: 0, width: 0, height: 0 };
        return { ...c, right: c.left + c.width, bottom: c.top + c.height, x: c.left, y: c.top, toJSON: () => '' } as DOMRect;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return cajas.get(this.id)?.width ?? 0;
    });
    // jsdom no sabe qué popover está abierto: se lo da por abierto mientras no esté `hidden`.
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, sel: string) {
        return sel === ':popover-open' ? true : matches.call(this, sel);
    });
    init(document);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const cuadro = () => new Promise<void>((ok) => requestAnimationFrame(() => ok()));
const x = (el: HTMLElement) => el.style.getPropertyValue('--ts-overlay-x');
const y = (el: HTMLElement) => el.style.getPropertyValue('--ts-overlay-y');

function alternar(panel: HTMLElement, nuevo: 'open' | 'closed') {
    const e = new Event('toggle');
    (e as Event & { newState?: string }).newState = nuevo;
    panel.dispatchEvent(e);
}

describe('Respaldo de posición por JS (navegador sin anclaje)', () => {
    it('con anclaje soportado no toca el panel: lo coloca el CSS', () => {
        soporte(true);
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        expect(panel.classList.contains('is-placed')).toBe(false);
        expect(panel.classList.contains('is-anchored')).toBe(true);
        expect(x(panel)).toBe('');
    });

    it('Menu: se abre bajo el disparador, alineado al inicio', () => {
        soporte(false);
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        expect(panel.classList.contains('is-placed')).toBe(true);
        expect(panel.classList.contains('is-anchored')).toBe(false);
        expect(x(panel)).toBe('100px');
        expect(y(panel)).toBe('136px');
        expect(panel.className).toContain('placement-bottom-start');
    });

    it('Menu: voltea hacia arriba cuando abajo no hay lugar', () => {
        soporte(false);
        cajas.set('m', { left: 100, top: 740, width: 100, height: 30 });
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        expect(panel.className).toContain('placement-top-start');
        expect(y(panel)).toBe(`${740 - 80 - 6}px`);
    });

    it('Menu: sigue al disparador al hacer scroll y deja de seguirlo al cerrar', async () => {
        soporte(false);
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        cajas.set('m', { left: 100, top: 60, width: 100, height: 30 });
        window.dispatchEvent(new Event('scroll'));
        window.dispatchEvent(new Event('scroll'));
        await cuadro();
        expect(y(panel)).toBe('96px');
        q('[data-ts-menu-trigger]').click();
        cajas.set('m', { left: 100, top: 10, width: 100, height: 30 });
        window.dispatchEvent(new Event('scroll'));
        await cuadro();
        expect(y(panel)).toBe('96px');
    });

    it('Menu: en RTL el alineado al inicio sale por la derecha del disparador', () => {
        soporte(false);
        vi.spyOn(window, 'getComputedStyle').mockImplementation(
            () => ({ direction: 'rtl', getPropertyValue: () => '' }) as unknown as CSSStyleDeclaration,
        );
        q('[data-ts-menu-trigger]').click();
        expect(x(q('#menu-1'))).toBe(`${200 - 120}px`);
    });

    it('Popover: se coloca respecto de su contenedor al abrirse', async () => {
        soporte(false);
        const panel = q('#pop-1');
        alternar(panel, 'open');
        expect(panel.classList.contains('is-placed')).toBe(true);
        expect(x(panel)).toBe('300px');
        expect(y(panel)).toBe('136px');
        alternar(panel, 'closed');
        cajas.set('p', { left: 10, top: 10, width: 100, height: 30 });
        window.dispatchEvent(new Event('resize'));
        await cuadro();
        expect(x(panel)).toBe('300px');
    });

    it('Combobox: toma el ancho del campo y se coloca bajo él', () => {
        soporte(false);
        q('#in').focus();
        q('#in').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        const panel = q('#lista');
        expect(panel.hidden).toBe(false);
        expect(panel.classList.contains('is-placed')).toBe(true);
        expect(panel.style.getPropertyValue('--ts-overlay-w')).toBe('240px');
        expect(x(panel)).toBe('50px');
        expect(y(panel)).toBe('438px');
        expect(panel.className).toContain('placement-bottom');
    });

    it('Combobox: sin lugar abajo pasa a placement-top', () => {
        soporte(false);
        cajas.set('ctl', { left: 50, top: 740, width: 240, height: 32 });
        q('#in').focus();
        q('#in').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        const panel = q('#lista');
        expect(panel.classList.contains('placement-top')).toBe(true);
        expect(panel.classList.contains('placement-bottom')).toBe(false);
    });

    it('Menu: el cambio de `dir` con el panel abierto se ve en la siguiente reposición', async () => {
        soporte(false);
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        expect(x(panel)).toBe('100px');
        vi.spyOn(window, 'getComputedStyle').mockImplementation(
            () => ({ direction: 'rtl', getPropertyValue: () => '' }) as unknown as CSSStyleDeclaration,
        );
        window.dispatchEvent(new Event('resize'));
        await cuadro();
        expect(x(panel)).toBe(`${200 - 120}px`);
    });

    it('Combobox: el panel vuelve al lado preferido en cada reposición, no se queda donde volteó', async () => {
        soporte(false);
        cajas.set('ctl', { left: 50, top: 740, width: 240, height: 32 });
        q('#in').focus();
        q('#in').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        const panel = q('#lista');
        expect(panel.classList.contains('placement-top')).toBe(true);
        cajas.set('ctl', { left: 50, top: 200, width: 240, height: 32 });
        window.dispatchEvent(new Event('scroll'));
        await cuadro();
        expect(panel.classList.contains('placement-bottom')).toBe(true);
        expect(y(panel)).toBe('238px');
    });

    it('un panel más alto que el lado elegido recibe --ts-overlay-h, y se mide sin ese límite', async () => {
        soporte(false);
        cajas.set('menu-1', { left: 0, top: 0, width: 120, height: 900 });
        cajas.set('m', { left: 100, top: 400, width: 100, height: 30 });
        q('[data-ts-menu-trigger]').click();
        const panel = q('#menu-1');
        // Abajo quedan 800 - 430 - 6 - 8 = 356 px; arriba 400 - 6 - 8 = 386: voltea arriba con ese alto.
        expect(panel.style.getPropertyValue('--ts-overlay-h')).toBe('386px');
        expect(y(panel)).toBe(`${400 - 386 - 6}px`);
        cajas.set('menu-1', { left: 0, top: 0, width: 120, height: 80 });
        window.dispatchEvent(new Event('resize'));
        await cuadro();
        expect(panel.style.getPropertyValue('--ts-overlay-h')).toBe('');
    });

    it('100 aperturas y cierres no dejan listeners ni observadores', async () => {
        soporte(false);
        const alta = vi.spyOn(window, 'addEventListener');
        const baja = vi.spyOn(window, 'removeEventListener');
        const vivos = new Set<object>();
        class Observador {
            constructor(public cb: () => void) { vivos.add(this); }
            observe() {}
            disconnect() { vivos.delete(this); }
        }
        vi.stubGlobal('MutationObserver', Observador);
        const boton = q('[data-ts-menu-trigger]');
        for (let i = 0; i < 100; i++) {
            boton.click();
            boton.click();
        }
        const cuenta = (spy: typeof alta) => spy.mock.calls.filter(([t]) => t === 'scroll' || t === 'resize').length;
        expect(cuenta(alta)).toBe(cuenta(baja));
        expect(vivos.size).toBe(0);
    });

    it('un panel abierto que sale del documento no queda retenido ni deja listeners', async () => {
        soporte(false);
        const baja = vi.spyOn(window, 'removeEventListener');
        q('[data-ts-menu-trigger]').click();
        q('#m').remove();
        window.dispatchEvent(new Event('scroll'));
        await cuadro();
        await cuadro();
        expect(baja.mock.calls.filter(([t]) => t === 'scroll').length).toBe(1);
    });
});
