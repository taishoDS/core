// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { init } from './index';

const boton = (attr: string, nombre: string) => `<button type="button" class="ts button size-sm variant-secondary shape-circle is-icon-only" ${attr} aria-label="${nombre}">‹</button>`;

function html({ n = 5, autoplay = 0, loop = false, indice }: { n?: number; autoplay?: number; loop?: boolean; indice?: number } = {}): string {
    const slides = Array.from({ length: n }, (_, i) => `<div class="ts carousel-slide snap-start min-w-0" data-ts-carousel-slide role="tabpanel" aria-roledescription="slide"><a href="#p${i}">Proyecto ${i + 1}</a></div>`).join('');
    return `<section class="ts carousel" data-ts-carousel aria-roledescription="carousel" aria-label="Proyectos del equipo"${autoplay ? ` data-ts-carousel-autoplay="${autoplay}"` : ''}${loop ? ' data-ts-carousel-loop' : ''}${indice !== undefined ? ` data-ts-carousel-index="${indice}"` : ''}>
  <div class="ts carousel-controls" data-ts-carousel-controls hidden>
    ${autoplay ? boton('data-ts-carousel-play', 'Detener') : ''}${boton('data-ts-carousel-prev', 'Diapositiva anterior')}${boton('data-ts-carousel-next', 'Diapositiva siguiente')}
  </div>
  <div class="ts carousel-track scroll-area orientation-horizontal snap-x" data-ts-carousel-track role="group" aria-label="Diapositivas" tabindex="0">${slides}</div>
  <span class="ts sr-only" role="status" data-ts-carousel-status></span>
  <div class="ts carousel-dots" data-ts-carousel-dots role="tablist" aria-label="Elegir diapositiva" hidden>
    <button type="button" class="ts carousel-dot" data-ts-carousel-dot role="tab" aria-selected="true" tabindex="0" aria-label="Diapositiva 1 de 1"></button>
  </div>
  <span class="ts carousel-counter" data-ts-carousel-counter hidden></span>
</section>`;
}

function montar(opciones?: Parameters<typeof html>[0]): HTMLElement {
    document.body.innerHTML = html(opciones);
    init(document);
    return document.body.firstElementChild as HTMLElement;
}
const q = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const qq = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const seleccion = () => qq('[data-ts-carousel-dot]').map((d) => d.getAttribute('aria-selected'));
const tecla = (el: HTMLElement, key: string) => el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

let original: typeof window.matchMedia;
beforeEach(() => {
    document.documentElement.lang = 'es';
    document.body.innerHTML = '';
    original = window.matchMedia;
});
afterEach(() => {
    window.matchMedia = original;
    vi.useRealTimers();
});

describe('Carousel (Core): dibujo', () => {
    it('muestra los controles y un punto por página, con roles, nombres y vínculos', () => {
        montar();
        expect(q('[data-ts-carousel-controls]').hidden).toBe(false);
        expect(q('[data-ts-carousel-dots]').hidden).toBe(false);
        const puntos = qq('[data-ts-carousel-dot]');
        expect(puntos).toHaveLength(5);
        expect(puntos.map((d) => d.getAttribute('aria-label'))).toEqual([1, 2, 3, 4, 5].map((n) => `Diapositiva ${n} de 5`));
        expect(puntos.map((d) => d.tabIndex)).toEqual([0, -1, -1, -1, -1]);
        const slides = qq('[data-ts-carousel-slide]');
        expect(slides.map((s) => s.getAttribute('aria-label'))).toEqual(['1 de 5', '2 de 5', '3 de 5', '4 de 5', '5 de 5']);
        puntos.forEach((d, i) => expect(d.getAttribute('aria-controls')).toBe(slides[i].id));
        expect(q('[data-ts-carousel]').getAttribute('data-ts-carousel-index')).toBe('0');
    });

    it('en el primer extremo, «anterior» queda con aria-disabled (no disabled)', () => {
        montar();
        const prev = q<HTMLButtonElement>('[data-ts-carousel-prev]');
        expect(prev.getAttribute('aria-disabled')).toBe('true');
        expect(prev.disabled).toBe(false);
        expect(q('[data-ts-carousel-next]').hasAttribute('aria-disabled')).toBe(false);
    });

    it('sin rotación no hay botón de pausa; el riel no es región viva y la de estado empieza vacía', () => {
        const raiz = montar();
        expect(q('[data-ts-carousel-track]').hasAttribute('aria-live')).toBe(false);
        expect(q('[data-ts-carousel-status]').textContent).toBe('');
        expect(raiz.classList.contains('is-paused')).toBe(true);
    });

    it('aria-busy: mientras carga no hay controles, puntos ni rotación', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        document.body.innerHTML = html({ autoplay: 1000 }).replace('data-ts-carousel aria', 'data-ts-carousel aria-busy="true" aria');
        init(document);
        const raiz = q('[data-ts-carousel]');
        expect(q('[data-ts-carousel-controls]').hidden).toBe(true);
        expect(q('[data-ts-carousel-dots]').hidden).toBe(true);
        vi.advanceTimersByTime(3000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('0');
    });

    it('una diapositiva: sin controles, sin puntos y el riel sin parada de Tab', () => {
        montar({ n: 1 });
        expect(q('[data-ts-carousel-controls]').hidden).toBe(true);
        expect(q('[data-ts-carousel-dots]').hidden).toBe(true);
        expect(q('[data-ts-carousel-track]').hasAttribute('tabindex')).toBe(false);
    });

    it('cero diapositivas: no dibuja nada', () => {
        const raiz = montar({ n: 0 });
        expect(raiz.hidden).toBe(true);
    });

    it('sin violaciones de axe', async () => {
        montar({ autoplay: 5000 });
        expect(await axe(document.body)).toHaveNoViolations();
    });
});

describe('Carousel (Core): navegación', () => {
    it('«siguiente» avisa (cancelable) antes de cambiar, el foco queda en el botón', () => {
        const raiz = montar();
        const avisos: CustomEvent[] = [];
        raiz.addEventListener('ts:change', (e) => avisos.push(e));
        const next = q<HTMLButtonElement>('[data-ts-carousel-next]');
        next.focus();
        next.click();
        expect(avisos.map((e) => [e.detail.component, e.detail.index, e.cancelable])).toEqual([['carousel', 1, true]]);
        expect(seleccion()).toEqual(['false', 'true', 'false', 'false', 'false']);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
        expect(q('[data-ts-carousel-prev]').hasAttribute('aria-disabled')).toBe(false);
        expect(document.activeElement).toBe(next);
        expect(q('[data-ts-carousel-status]').textContent).toBe('Diapositiva 2 de 5');
    });

    it('la región de estado dice el nombre propio de la diapositiva si lo trae', () => {
        document.body.innerHTML = html().replace('role="tabpanel" aria-roledescription="slide"><a href="#p1">', 'role="tabpanel" aria-roledescription="slide" aria-label="API de pagos"><a href="#p1">');
        init(document);
        q('[data-ts-carousel-next]').click();
        expect(q('[data-ts-carousel-status]').textContent).toBe('API de pagos');
    });

    it('frenado, el DOM queda igual', () => {
        const raiz = montar();
        raiz.addEventListener('ts:change', (e) => e.preventDefault());
        const antes = raiz.outerHTML;
        q('[data-ts-carousel-next]').click();
        expect(raiz.outerHTML).toBe(antes);
    });

    it('en el último extremo, «siguiente» no hace nada y el foco no cae a body', () => {
        const raiz = montar({ indice: 4 });
        const next = q<HTMLButtonElement>('[data-ts-carousel-next]');
        expect(next.getAttribute('aria-disabled')).toBe('true');
        let avisos = 0;
        raiz.addEventListener('ts:change', () => avisos++);
        next.focus();
        next.click();
        expect(avisos).toBe(0);
        expect(document.activeElement).toBe(next);
    });

    it('con bucle, «siguiente» en la última vuelve a la primera', () => {
        montar({ loop: true, indice: 4 });
        expect(q('[data-ts-carousel-next]').hasAttribute('aria-disabled')).toBe(false);
        q('[data-ts-carousel-next]').click();
        expect(seleccion()[0]).toBe('true');
    });

    it('los puntos: una parada, flechas e Inicio/Fin mueven el foco y eligen (activación automática)', () => {
        montar();
        const puntos = qq('[data-ts-carousel-dot]');
        puntos[0].focus();
        tecla(puntos[0], 'ArrowRight');
        expect(document.activeElement).toBe(puntos[1]);
        expect(seleccion()[1]).toBe('true');
        tecla(puntos[1], 'End');
        expect(document.activeElement).toBe(puntos[4]);
        expect(puntos.map((d) => d.tabIndex)).toEqual([-1, -1, -1, -1, 0]);
        tecla(puntos[4], 'ArrowRight');
        expect(document.activeElement).toBe(puntos[4]);
        tecla(puntos[4], 'Home');
        expect(seleccion()[0]).toBe('true');
    });

    it('un clic en un punto va a esa diapositiva', () => {
        const raiz = montar();
        qq('[data-ts-carousel-dot]')[3].click();
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('3');
    });

    it('cambiar data-ts-carousel-index desde el código desplaza sin avisar', async () => {
        const raiz = montar();
        let avisos = 0;
        raiz.addEventListener('ts:change', () => avisos++);
        raiz.setAttribute('data-ts-carousel-index', '2');
        await Promise.resolve();
        expect(seleccion()[2]).toBe('true');
        expect(avisos).toBe(0);
    });

    it('lo montado después se dibuja igual', async () => {
        montar();
        const otro = document.createElement('div');
        otro.innerHTML = html({ n: 3 });
        document.body.append(otro);
        await new Promise((r) => setTimeout(r, 20));
        expect(otro.querySelectorAll('[data-ts-carousel-dot]')).toHaveLength(3);
        expect(otro.querySelector<HTMLElement>('[data-ts-carousel-controls]')!.hidden).toBe(false);
    });
});

describe('Carousel (Core): rotación automática', () => {
    it('gira sola, avisa cancelable y el riel queda en aria-live off', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000, loop: true });
        expect(raiz.classList.contains('is-paused')).toBe(false);
        expect(raiz.classList.contains('is-rotating')).toBe(true);
        expect(raiz.style.getPropertyValue('--ts-carousel-autoplay')).toBe('1000ms');
        expect(q('[data-ts-carousel-play]').getAttribute('aria-label')).toBe('Detener la rotación automática');
        const avisos: CustomEvent[] = [];
        raiz.addEventListener('ts:change', (e) => avisos.push(e));
        vi.advanceTimersByTime(1000);
        expect(avisos.map((e) => [e.detail.index, e.cancelable])).toEqual([[1, true]]);
        // Mientras gira no anuncia: cambiaría sola cada pocos segundos.
        expect(q('[data-ts-carousel-status]').textContent).toBe('');
        vi.advanceTimersByTime(1000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('2');
    });

    it('con prefers-reduced-motion: reduce no arranca; el botón la inicia a mano', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: s.includes('reduce'), media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        const play = q('[data-ts-carousel-play]');
        expect(raiz.classList.contains('is-paused')).toBe(true);
        expect(play.getAttribute('aria-label')).toBe('Iniciar la rotación automática');
        expect(play.hasAttribute('aria-pressed')).toBe(false);
        vi.advanceTimersByTime(3000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('0');
        play.click();
        expect(raiz.classList.contains('is-paused')).toBe(false);
        expect(play.getAttribute('aria-label')).toBe('Detener la rotación automática');
        expect(play.isConnected).toBe(true);
        vi.advanceTimersByTime(1000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
    });

    it('la navegación manual la detiene y no vuelve', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        q('[data-ts-carousel-next]').click();
        expect(raiz.classList.contains('is-paused')).toBe(true);
        expect(raiz.classList.contains('is-rotating')).toBe(false);
        expect(q('[data-ts-carousel-status]').textContent).toBe('Diapositiva 2 de 5');
        vi.advanceTimersByTime(5000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
    });

    it('el foco de teclado adentro la detiene y no vuelve sola', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        q('[data-ts-carousel-play]').focus();
        expect(raiz.classList.contains('is-paused')).toBe(true);
        q('[data-ts-carousel-play]').blur();
        vi.advanceTimersByTime(5000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('0');
    });

    it('el puntero encima la pausa y al salir sigue', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        const entrar = new Event('pointerenter') as PointerEvent;
        Object.defineProperty(entrar, 'pointerType', { value: 'mouse' });
        raiz.dispatchEvent(entrar);
        vi.advanceTimersByTime(3000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('0');
        expect(raiz.classList.contains('is-paused')).toBe(false);
        raiz.dispatchEvent(new Event('pointerleave'));
        vi.advanceTimersByTime(1000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
    });

    it('con la pestaña oculta se pausa y al volver sigue', () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        let oculta = true;
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => oculta });
        document.dispatchEvent(new Event('visibilitychange'));
        expect(raiz.classList.contains('is-rotating')).toBe(false);
        vi.advanceTimersByTime(3000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('0');
        oculta = false;
        document.dispatchEvent(new Event('visibilitychange'));
        vi.advanceTimersByTime(1000);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
        delete (document as unknown as { hidden?: boolean }).hidden;
    });
});

describe('Carousel (Core): raíz que sale del documento', () => {
    it('suelta relojes y observadores; si vuelve, se vuelve a dibujar', async () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {} })) as unknown as typeof window.matchMedia;
        const raiz = montar({ autoplay: 1000 });
        raiz.remove();
        document.dispatchEvent(new Event('visibilitychange'));
        let avisos = 0;
        raiz.addEventListener('ts:change', () => avisos++);
        vi.advanceTimersByTime(5000);
        expect(avisos).toBe(0);
        raiz.setAttribute('data-ts-carousel-index', '3');
        await Promise.resolve();
        expect(raiz.querySelectorAll<HTMLElement>('[data-ts-carousel-dot]')[3].getAttribute('aria-selected')).toBe('false');
        document.body.append(raiz);
        init(document);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('3');
    });
});

describe('Carousel (Core): revisión UX', () => {
    it('frenado desde un punto con el teclado, el foco queda en el elegido', () => {
        const raiz = montar();
        raiz.addEventListener('ts:change', (e) => e.preventDefault());
        const puntos = qq('[data-ts-carousel-dot]');
        puntos[0].focus();
        tecla(puntos[0], 'ArrowRight');
        expect(document.activeElement).toBe(puntos[0]);
        expect(seleccion()[0]).toBe('true');
    });

    it('una sola diapositiva no es tabpanel ni se llama «1 de 1»', () => {
        montar({ n: 1 });
        const s = q('[data-ts-carousel-slide]');
        expect(s.hasAttribute('role')).toBe(false);
        expect(s.hasAttribute('aria-roledescription')).toBe(false);
        expect(s.hasAttribute('aria-label')).toBe(false);
    });

    it('el contador se ve como «1 / 5» y se lee como «Diapositiva 1 de 5»', () => {
        montar();
        const c = q('[data-ts-carousel-counter]');
        expect(c.children[0].getAttribute('aria-hidden')).toBe('true');
        expect(c.children[0].textContent).toBe('1 / 5');
        expect(c.children[1].className).toBe('ts sr-only');
        expect(c.children[1].textContent).toBe('Diapositiva 1 de 5');
    });

    it('con aria-busy la región de estado dice «Cargando» y se vacía al terminar', async () => {
        document.body.innerHTML = html().replace('data-ts-carousel aria', 'data-ts-carousel aria-busy="true" aria');
        init(document);
        const raiz = q('[data-ts-carousel]');
        expect(q('[data-ts-carousel-status]').textContent).toBe('Cargando');
        raiz.removeAttribute('aria-busy');
        await Promise.resolve();
        expect(q('[data-ts-carousel-status]').textContent).toBe('');
        expect(q('[data-ts-carousel-controls]').hidden).toBe(false);
    });
});

/** El HTML de un Carousel con miniaturas: una por diapositiva, que escribe quien arma la página (el Core no las clona). */
function htmlMiniaturas({ n = 5, loop = false, ocupado = false, indice }: { n?: number; loop?: boolean; ocupado?: boolean; indice?: number } = {}): string {
    const slides = Array.from({ length: n }, (_, i) => `<div class="ts carousel-slide snap-start min-w-0" data-ts-carousel-slide role="tabpanel" aria-roledescription="slide"><img src="/c${i}.svg" alt="Captura ${i + 1}"></div>`).join('');
    const minis = Array.from({ length: n }, (_, i) => `<button type="button" class="ts carousel-thumb" data-ts-carousel-thumb role="tab" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" aria-label="Diapositiva ${i + 1} de ${n}"><img src="/c${i}.svg" alt=""></button>`).join('');
    return `<section class="ts carousel" data-ts-carousel aria-roledescription="carousel" aria-label="Capturas"${loop ? ' data-ts-carousel-loop' : ''}${ocupado ? ' aria-busy="true"' : ''}${indice !== undefined ? ` data-ts-carousel-index="${indice}"` : ''}>
  <div class="ts carousel-controls" data-ts-carousel-controls hidden>${boton('data-ts-carousel-prev', 'Diapositiva anterior')}${boton('data-ts-carousel-next', 'Diapositiva siguiente')}</div>
  <div class="ts carousel-track scroll-area orientation-horizontal snap-x" data-ts-carousel-track role="group" aria-label="Diapositivas" tabindex="0">${slides}</div>
  <span class="ts sr-only" role="status" data-ts-carousel-status></span>
  <div class="ts carousel-thumbs" data-ts-carousel-dots data-ts-carousel-thumbs role="tablist" aria-label="Elegir diapositiva" hidden>${minis}</div>
</section>`;
}
function montarMiniaturas(opciones?: Parameters<typeof htmlMiniaturas>[0]): HTMLElement {
    document.body.innerHTML = htmlMiniaturas(opciones);
    init(document);
    return document.body.firstElementChild as HTMLElement;
}
const elegidas = () => qq('[data-ts-carousel-thumb]').map((m) => m.getAttribute('aria-selected'));

describe('Carousel (Core): miniaturas', () => {
    it('criterio 1: muestra la tira; no clona ni borra las miniaturas; rol, nombre y panel que controla cada una', async () => {
        montarMiniaturas({ n: 5 });
        expect(q('[data-ts-carousel-thumbs]').hidden).toBe(false);
        const ms = qq('[data-ts-carousel-thumb]');
        expect(ms).toHaveLength(5);
        expect(qq('[data-ts-carousel-dot]')).toHaveLength(0);
        expect(ms.map((m) => m.getAttribute('role'))).toEqual(Array(5).fill('tab'));
        expect(ms.map((m) => m.getAttribute('aria-label'))).toEqual([1, 2, 3, 4, 5].map((n) => `Diapositiva ${n} de 5`));
        const slides = qq('[data-ts-carousel-slide]');
        ms.forEach((m, i) => expect(m.getAttribute('aria-controls')).toBe(slides[i].id));
        expect(await axe(document.body)).toHaveNoViolations();
    });

    it('criterio 1: el nombre sale de la plantilla del HTML (otro idioma) y el Core no lo pisa con el suyo', () => {
        document.body.innerHTML = htmlMiniaturas({ n: 3 }).replace(/Diapositiva (\d) de 3/g, 'Slide $1 of 3');
        init(document);
        expect(qq('[data-ts-carousel-thumb]').map((m) => m.getAttribute('aria-label'))).toEqual(['Slide 1 of 3', 'Slide 2 of 3', 'Slide 3 of 3']);
    });

    it('criterio 2: aria-selected y la parada de Tab siguen a la actual; un clic va a esa diapositiva', () => {
        const raiz = montarMiniaturas({ n: 4 });
        q<HTMLButtonElement>('[data-ts-carousel-thumb]:nth-child(3)').click();
        expect(elegidas()).toEqual(['false', 'false', 'true', 'false']);
        expect(qq('[data-ts-carousel-thumb]').map((m) => m.tabIndex)).toEqual([-1, -1, 0, -1]);
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('2');
        expect(q('[data-ts-carousel-status]').textContent).toBe('Diapositiva 3 de 4');
    });

    it('criterio 2: las flechas, Inicio y Fin mueven como en los puntos; con loop dan la vuelta; en RTL se invierten', () => {
        montarMiniaturas({ n: 3, loop: true });
        const m = () => qq('[data-ts-carousel-thumb]');
        m()[0].focus();
        tecla(m()[0], 'ArrowRight');
        expect(elegidas()).toEqual(['false', 'true', 'false']);
        expect(document.activeElement).toBe(m()[1]);
        tecla(m()[1], 'End');
        expect(elegidas()).toEqual(['false', 'false', 'true']);
        tecla(m()[2], 'ArrowRight');
        expect(elegidas()).toEqual(['true', 'false', 'false']);
        q('[data-ts-carousel-thumbs]').setAttribute('dir', 'rtl');
        tecla(m()[0], 'ArrowLeft');
        expect(elegidas()).toEqual(['false', 'true', 'false']);
    });

    it('criterio 3: nunca pasa al contador y trae la elegida a la vista desplazando la tira (no la página)', () => {
        const intoView = vi.fn();
        Element.prototype.scrollIntoView = intoView;
        montarMiniaturas({ n: 8 });
        const tira = q('[data-ts-carousel-thumbs]');
        const desplazar = vi.fn();
        tira.scrollBy = desplazar as unknown as typeof tira.scrollBy;
        tira.getBoundingClientRect = () => ({ left: 0, right: 200, top: 0, bottom: 72, width: 200, height: 72, x: 0, y: 0, toJSON() {} }) as DOMRect;
        qq('[data-ts-carousel-thumb]').forEach((m, i) => (m.getBoundingClientRect = () => ({ left: 4 + i * 72, right: 68 + i * 72, top: 4, bottom: 68, width: 64, height: 64, x: 4 + i * 72, y: 4, toJSON() {} }) as DOMRect));
        qq('[data-ts-carousel-thumb]')[6].click();
        expect(desplazar).toHaveBeenCalledTimes(1);
        expect(desplazar.mock.calls[0][0].left).toBeGreaterThan(0);
        expect(intoView).not.toHaveBeenCalled();
        expect(q('[data-ts-carousel-thumbs]').hidden).toBe(false);
    });

    it('criterio 6: mientras carga (aria-busy) la tira queda oculta', () => {
        montarMiniaturas({ n: 3, ocupado: true });
        expect(q('[data-ts-carousel-thumbs]').hidden).toBe(true);
    });
});
