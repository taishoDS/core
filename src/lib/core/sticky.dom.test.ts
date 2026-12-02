// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sincronizar, alCambiarClase } from './sticky';

const VAR = '--ts-sticky-offset';
const publicado = () => document.documentElement.style.getPropertyValue(VAR);

const observadores: (() => void)[] = [];
class RO {
    constructor(cb: () => void) { observadores.push(cb); }
    observe() {}
    unobserve() {}
    disconnect() {}
}

const altos: Record<string, number> = { 'nav-bar-root': 64, banner: 49, 'table-header': 27 };

beforeEach(() => {
    vi.stubGlobal('ResizeObserver', RO);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const clave = Object.keys(altos).find((c) => this.classList.contains(c));
        return { height: clave ? altos[clave] : 0 } as DOMRect;
    });
});
afterEach(() => {
    document.body.innerHTML = '';
    sincronizar(document);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const poner = (html: string) => {
    document.body.insertAdjacentHTML('beforeend', html);
    sincronizar(document);
};

describe('--ts-sticky-offset (Core)', () => {
    it('la barra con is-sticky publica su alto; sin is-sticky, nada', () => {
        poner('<div class="ts nav-bar-root"></div>');
        expect(publicado()).toBe('');
        poner('<div class="ts nav-bar-root is-sticky"></div>');
        expect(publicado()).toBe('64px');
    });

    it('suma barra, banner y encabezado de tabla', () => {
        poner('<div class="ts nav-bar-root is-sticky"></div><div class="ts banner is-sticky"></div><div class="ts table-wrapper is-sticky"><table><thead class="ts table-header"></thead></table></div>');
        expect(publicado()).toBe('140px');
    });

    it('la tabla sin is-sticky en el wrapper no cuenta', () => {
        poner('<div class="ts table-wrapper"><table><thead class="ts table-header"></thead></table></div>');
        expect(publicado()).toBe('');
    });

    it('al quitar el elemento, o su is-sticky, deja de contar', () => {
        poner('<div class="ts banner is-sticky" id="b"></div><div class="ts nav-bar-root is-sticky" id="n"></div>');
        expect(publicado()).toBe('113px');
        const banner = document.getElementById('b')!;
        banner.classList.remove('is-sticky');
        alCambiarClase(document, [banner]);
        expect(publicado()).toBe('64px');
        document.getElementById('n')!.remove();
        observadores.forEach((cb) => cb());
        expect(publicado()).toBe('');
    });

    it('un cambio de alto lo actualiza', () => {
        poner('<div class="ts nav-bar-root is-sticky"></div>');
        altos['nav-bar-root'] = 120;
        observadores.forEach((cb) => cb());
        expect(publicado()).toBe('120px');
        altos['nav-bar-root'] = 64;
    });
});
