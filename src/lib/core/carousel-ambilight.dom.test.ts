// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { init } from './index';
import { muestreable } from './carousel-ambilight';

const CAPA = '[data-carousel-ambilight]';
const COPIA = '[data-carousel-ambilight-copy]';

const slide = (contenido: string, atributos = '') =>
    `<div class="ts carousel-slide snap-start min-w-0" data-ts-carousel-slide role="tabpanel" aria-roledescription="slide" ${atributos}>${contenido}</div>`;

function html(slides: string[], atributos = 'data-ts-carousel-ambilight'): string {
    return `<section class="ts carousel" data-ts-carousel ${atributos} aria-roledescription="carousel" aria-label="Proyectos del equipo">
  <div class="ts carousel-controls" data-ts-carousel-controls hidden>
    <button type="button" class="ts button" data-ts-carousel-prev aria-label="Diapositiva anterior">‹</button>
    <button type="button" class="ts button" data-ts-carousel-next aria-label="Diapositiva siguiente">›</button>
  </div>
  <div class="ts carousel-track scroll-area orientation-horizontal snap-x" data-ts-carousel-track role="group" aria-label="Diapositivas" tabindex="0">${slides.join('')}</div>
  <span class="ts sr-only" role="status" data-ts-carousel-status></span>
  <div class="ts carousel-dots" data-ts-carousel-dots role="tablist" aria-label="Elegir diapositiva" hidden>
    <button type="button" class="ts carousel-dot" data-ts-carousel-dot role="tab" aria-selected="true" tabindex="0" aria-label="Diapositiva 1 de 1"></button>
  </div>
  <span class="ts carousel-counter" data-ts-carousel-counter hidden></span>
</section>`;
}

const proyectos = ['Panel de control', 'API de pagos', 'Sitio marketing'].map((n, i) => slide(`<div class="ts card" id="tarjeta-${i}"><h3>${n}</h3><a href="#p${i}" tabindex="0">Despliegues</a><input name="busqueda" id="campo-${i}" aria-label="Buscar despliegues"></div>`));

function montar(slides: string[], atributos?: string): HTMLElement {
    document.body.innerHTML = html(slides, atributos);
    init(document);
    return document.body.firstElementChild as HTMLElement;
}
const q = <T extends HTMLElement>(sel: string, desde: ParentNode = document) => desde.querySelector<T>(sel)!;
const qq = (sel: string, desde: ParentNode = document) => [...desde.querySelectorAll<HTMLElement>(sel)];
const tick = () => new Promise((r) => setTimeout(r, 0));
const copiaActiva = () => q(`${COPIA}.is-active`);

const original = window.matchMedia;
const proto = HTMLCanvasElement.prototype.getContext;
beforeEach(() => {
    document.documentElement.lang = 'es';
    document.body.innerHTML = '';
});
afterEach(() => {
    window.matchMedia = original;
    HTMLCanvasElement.prototype.getContext = proto;
    vi.useRealTimers();
});

describe('Carousel con ambilight (Core): la copia', () => {
    it('sin el atributo no hay capa ni cambia el marcado', () => {
        const raiz = montar(proyectos, '');
        expect(raiz.querySelector(CAPA)).toBeNull();
        expect(raiz.hasAttribute('data-ts-carousel-ambilight')).toBe(false);
    });

    it('con el atributo, la capa va antes del riel, sin foco ni lectura', () => {
        const raiz = montar(proyectos);
        const capa = q(CAPA);
        expect(capa.nextElementSibling).toBe(q('[data-ts-carousel-track]'));
        expect(capa.getAttribute('aria-hidden')).toBe('true');
        expect(capa.hasAttribute('inert')).toBe(true);
        // Alpine no inicializa nada adentro (con su prefijo de siempre o con `data-x-`) cuando el carrusel está en un `x-data`.
        expect(capa.hasAttribute('x-ignore')).toBe(true);
        expect(capa.hasAttribute('data-x-ignore')).toBe(true);
        expect(raiz.querySelectorAll(CAPA)).toHaveLength(1);
    });

    it('copia la diapositiva a la vista y sólo esa', () => {
        montar(proyectos);
        const copia = copiaActiva();
        expect(copia.textContent).toContain('Panel de control');
        expect(copia.textContent).not.toContain('API de pagos');
        expect(qq(COPIA)).toHaveLength(1);
    });

    it('la copia no repite ids, nombres de campo ni atributos del Core, y no deja nada tabulable ni con rol', () => {
        montar(proyectos);
        const copia = copiaActiva();
        const todos = [copia, ...qq('*', copia)];
        for (const el of todos) {
            expect(el.hasAttribute('id')).toBe(false);
            expect(el.hasAttribute('name')).toBe(false);
            expect(el.hasAttribute('tabindex')).toBe(false);
            expect(el.hasAttribute('role')).toBe(false);
            expect([...el.attributes].filter((a) => a.name.startsWith('data-ts-') || a.name.startsWith('aria-'))).toEqual([]);
        }
        const ids = qq('[id]').map((e) => e.id);
        expect(new Set(ids).size).toBe(ids.length);
        // Conserva lo que da forma (las clases) para que mida igual que la real.
        expect(copia.querySelector('.carousel-slide')).not.toBeNull();
        expect(copia.querySelector('.card')).not.toBeNull();
    });

    it('el Core no inicializa la copia: no suma diapositivas ni puntos', () => {
        montar(proyectos);
        expect(qq('[data-ts-carousel-slide]')).toHaveLength(3);
        expect(qq('[data-ts-carousel-dot]')).toHaveLength(3);
    });

    it('sigue a la diapositiva al navegar: el atributo de índice cambia la copia y la anterior sale', async () => {
        const raiz = montar(proyectos);
        q('[data-ts-carousel-next]').click();
        await tick();
        expect(raiz.getAttribute('data-ts-carousel-index')).toBe('1');
        expect(copiaActiva().textContent).toContain('API de pagos');
        expect(qq(COPIA)).toHaveLength(2);
        expect(qq(`${COPIA}.is-leaving`)).toHaveLength(1);
        expect(qq(`${COPIA}.is-leaving`)[0].textContent).toContain('Panel de control');
    });

    it('la copia que sale se retira cuando termina su fundido', async () => {
        vi.useFakeTimers();
        montar(proyectos);
        q('[data-ts-carousel-next]').click();
        await vi.advanceTimersByTimeAsync(10);
        expect(qq(COPIA)).toHaveLength(2);
        await vi.advanceTimersByTimeAsync(1500);
        expect(qq(COPIA)).toHaveLength(1);
    });

    it('con un solo carrusel cargando (aria-busy) no hay copia ni capa; al terminar de cargar vuelve', async () => {
        const raiz = montar(proyectos);
        raiz.setAttribute('aria-busy', 'true');
        await tick();
        expect(qq(COPIA)).toHaveLength(0);
        expect(raiz.querySelector(CAPA)).toBeNull();
        raiz.removeAttribute('aria-busy');
        await tick();
        expect(q(CAPA).nextElementSibling).toBe(q('[data-ts-carousel-track]'));
        expect(copiaActiva().textContent).toContain('Panel de control');
    });

    it('si arranca cargando (aria-busy) no inserta la capa', () => {
        document.body.innerHTML = html(proyectos);
        document.body.firstElementChild!.setAttribute('aria-busy', 'true');
        init(document);
        expect(document.querySelector(CAPA)).toBeNull();
    });

    it('si la app saca el atributo, la capa desaparece; si lo vuelve a poner, vuelve', async () => {
        const raiz = montar(proyectos);
        raiz.removeAttribute('data-ts-carousel-ambilight');
        await tick();
        expect(raiz.querySelector(CAPA)).toBeNull();
        raiz.setAttribute('data-ts-carousel-ambilight', '');
        init(document);
        expect(raiz.querySelector(CAPA)).not.toBeNull();
        expect(copiaActiva().textContent).toContain('Panel de control');
    });

    it('sin violaciones de axe', async () => {
        const raiz = montar(proyectos);
        expect(await axe(raiz)).toHaveNoViolations();
    });
});

describe('Carousel con ambilight (Core): imagen, video, iframe', () => {
    it('una imagen se copia (con el alt vacío) y sigue siendo una imagen', () => {
        montar([slide('<img src="/ejemplos/carousel/panel.svg" alt="Panel de control" class="ts w-full">')]);
        const img = q<HTMLImageElement>('img', copiaActiva());
        expect(img.getAttribute('src')).toBe('/ejemplos/carousel/panel.svg');
        expect(img.getAttribute('alt')).toBe('');
        expect(img.className).toBe('ts w-full');
    });

    it('un video con póster queda en su póster: sin video, sin descargar ni sonar', () => {
        montar([slide('<video class="ts w-full" src="/ejemplos/carousel/despliegue.webm" poster="/ejemplos/carousel/despliegue-poster.jpg" autoplay loop muted controls></video>')]);
        const copia = copiaActiva();
        expect(copia.querySelector('video, audio, source')).toBeNull();
        const img = q<HTMLImageElement>('img', copia);
        expect(img.getAttribute('src')).toBe('/ejemplos/carousel/despliegue-poster.jpg');
        expect(img.className).toBe('ts w-full');
    });

    it('un video sin póster usa el póster de la diapositiva y, sin él, un bloque de color', () => {
        montar([
            slide('<video src="/v.webm"></video>', 'data-ts-carousel-ambilight-poster="/ejemplos/carousel/panel.svg"'),
            slide('<video src="/v.webm" width="640" height="360"></video>', 'data-ts-carousel-ambilight-color="rebeccapurple"'),
        ]);
        expect(q<HTMLImageElement>('img', copiaActiva()).getAttribute('src')).toBe('/ejemplos/carousel/panel.svg');
        const raiz = q('[data-ts-carousel]');
        raiz.setAttribute('data-ts-carousel-index', '1');
        return tick().then(() => {
            const bloque = q(`${COPIA}.is-active [data-carousel-ambilight-color]`);
            expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-color')).toBe('rebeccapurple');
            expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-ratio')).toBe('1.778');
        });
    });

    it('el póster explícito manda: el de la diapositiva le gana al `poster` del video; sin él, el del video', async () => {
        montar([
            slide('<video class="ts w-full" src="/v.webm" poster="/ejemplos/carousel/despliegue-poster.jpg"></video>', 'data-ts-carousel-ambilight-poster="/ejemplos/carousel/marketing.svg"'),
            slide('<video class="ts w-full" src="/v.webm" poster="/ejemplos/carousel/despliegue-poster.jpg"></video>', 'data-ts-carousel-ambilight-color="rebeccapurple"'),
        ]);
        expect(q<HTMLImageElement>('img', copiaActiva()).getAttribute('src')).toBe('/ejemplos/carousel/marketing.svg');
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        await tick();
        // El color es el último recurso: con el `poster` del video no se usa.
        expect(q<HTMLImageElement>('img', copiaActiva()).getAttribute('src')).toBe('/ejemplos/carousel/despliegue-poster.jpg');
        expect(copiaActiva().querySelector('[data-carousel-ambilight-color]')).toBeNull();
    });

    it('`--ts-carousel-ambilight-color` en la raíz llega al bloque de color por herencia: el bloque sólo lo escribe con un color propio', async () => {
        montar([slide('<iframe src="https://example.com/embed" title="Video"></iframe>'), slide('<iframe src="https://example.com/embed" title="Video"></iframe>', 'data-ts-carousel-ambilight-color="rebeccapurple"')], 'data-ts-carousel-ambilight style="--ts-carousel-ambilight-color: teal"');
        const bloque = q(`${COPIA}.is-active [data-carousel-ambilight-color]`);
        expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-color')).toBe('');
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        await tick();
        expect(q(`${COPIA}.is-active [data-carousel-ambilight-color]`).style.getPropertyValue('--ts-carousel-ambilight-color')).toBe('rebeccapurple');
        // La regla del bloque lee la variable (heredada de la raíz) antes del color primario del tema.
        const css = readFileSync(resolve(__dirname, '../css/components.css'), 'utf8');
        expect(css).toContain('& [data-carousel-ambilight-color] { aspect-ratio: var(--ts-carousel-ambilight-ratio, 16 / 9); background-color: var(--ts-carousel-ambilight-color, var(--color-primary-solid)); min-inline-size: var(--ts-carousel-ambilight-width, auto); max-inline-size: var(--ts-carousel-ambilight-width, none); }');
    });

    it('un iframe no se copia: queda el póster de la diapositiva o un color', () => {
        montar([
            slide('<iframe class="ts w-full" src="https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ" title="Video"></iframe>', 'data-ts-carousel-ambilight-poster="/ejemplos/carousel/pagos.svg"'),
            slide('<iframe src="https://example.com/embed" title="Video"></iframe>'),
        ]);
        const copia = copiaActiva();
        expect(copia.querySelector('iframe')).toBeNull();
        expect(q<HTMLImageElement>('img', copia).getAttribute('src')).toBe('/ejemplos/carousel/pagos.svg');
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        return tick().then(() => {
            expect(q(`${COPIA}.is-active iframe`, document)).toBeNull();
            expect(q(`${COPIA}.is-active [data-carousel-ambilight-color]`)).not.toBeNull();
        });
    });

    it('no quedan medios que carguen o suenen: ni scripts, ni audio, ni embed, ni canvas', () => {
        montar([slide('<audio src="/a.mp3" autoplay></audio><embed src="/x.swf"><canvas width="10" height="10"></canvas><script>window.__copiado = true</script><p>Despliegue completado.</p>')]);
        const copia = copiaActiva();
        expect(copia.querySelector('audio, embed, canvas, script, object, iframe, video')).toBeNull();
        expect(copia.textContent).toContain('Despliegue completado.');
    });
});

describe('Carousel con ambilight (Core): modo en vivo', () => {
    const video = '<video class="ts w-full" src="/ejemplos/carousel/despliegue.webm" poster="/ejemplos/carousel/despliegue-poster.jpg" muted loop></video>';
    const preparar = (contexto: unknown = { drawImage: vi.fn(), globalAlpha: 1 }) => {
        HTMLCanvasElement.prototype.getContext = vi.fn(() => contexto) as unknown as typeof HTMLCanvasElement.prototype.getContext;
        const v = q<HTMLVideoElement>('[data-ts-carousel-slide] video');
        Object.defineProperty(v, 'readyState', { value: 4, configurable: true });
        Object.defineProperty(v, 'videoWidth', { value: 480, configurable: true });
        Object.defineProperty(v, 'videoHeight', { value: 270, configurable: true });
        let t = 0;
        Object.defineProperty(v, 'currentTime', { get: () => t, set: (x) => (t = x), configurable: true });
        return { v, contexto: contexto as { drawImage: ReturnType<typeof vi.fn>; globalAlpha: number } };
    };
    const sinReducir = () => (window.matchMedia = ((s: string) => ({ matches: false, media: s, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia);

    it('sin `live` el video queda en su póster aunque se pueda leer', async () => {
        vi.useFakeTimers();
        sinReducir();
        montar([slide(video)]);
        preparar();
        await vi.advanceTimersByTimeAsync(500);
        expect(copiaActiva().querySelector('canvas')).toBeNull();
        expect(copiaActiva().querySelector('img')).not.toBeNull();
    });

    it('con `live` y un video del mismo origen, un lienzo chico toma el lugar del póster y se dibuja cada cuadro', async () => {
        vi.useFakeTimers();
        sinReducir();
        document.body.innerHTML = html([slide(video)], 'data-ts-carousel-ambilight="live"');
        const { v, contexto } = preparar();
        init(document);
        await vi.advanceTimersByTimeAsync(10);
        const lienzo = q<HTMLCanvasElement>('canvas', copiaActiva());
        expect(lienzo.width).toBe(32);
        expect(lienzo.height).toBe(18);
        expect(lienzo.className).toBe('ts w-full');
        expect(copiaActiva().querySelector('img')).toBeNull();
        expect(contexto.drawImage).toHaveBeenCalledWith(v, 0, 0, 32, 18);
        const llamadas = contexto.drawImage.mock.calls.length;
        v.currentTime = 1;
        await vi.advanceTimersByTimeAsync(250);
        expect(contexto.drawImage.mock.calls.length).toBeGreaterThan(llamadas);
    });

    it('se pausa con la pestaña oculta y retoma al volver', async () => {
        vi.useFakeTimers();
        sinReducir();
        document.body.innerHTML = html([slide(video)], 'data-ts-carousel-ambilight="live"');
        const { v, contexto } = preparar();
        init(document);
        await vi.advanceTimersByTimeAsync(10);
        let oculto = true;
        Object.defineProperty(document, 'hidden', { get: () => oculto, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
        const antes = contexto.drawImage.mock.calls.length;
        v.currentTime = 2;
        await vi.advanceTimersByTimeAsync(500);
        expect(contexto.drawImage.mock.calls.length).toBe(antes);
        oculto = false;
        document.dispatchEvent(new Event('visibilitychange'));
        v.currentTime = 3;
        await vi.advanceTimersByTimeAsync(250);
        expect(contexto.drawImage.mock.calls.length).toBeGreaterThan(antes);
        delete (document as unknown as Record<string, unknown>).hidden;
    });

    it('con prefers-reduced-motion no arranca: queda el póster', async () => {
        vi.useFakeTimers();
        window.matchMedia = ((s: string) => ({ matches: s.includes('reduce'), media: s, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
        document.body.innerHTML = html([slide(video)], 'data-ts-carousel-ambilight="live"');
        const { contexto } = preparar();
        init(document);
        await vi.advanceTimersByTimeAsync(500);
        expect(contexto.drawImage).not.toHaveBeenCalled();
        expect(copiaActiva().querySelector('canvas')).toBeNull();
        expect(copiaActiva().querySelector('img')).not.toBeNull();
    });

    it('un video de otro origen sin CORS no se muestrea; con `crossorigin`, sí', async () => {
        vi.useFakeTimers();
        sinReducir();
        const ajeno = (extra = '') => `<video class="ts w-full" src="https://cdn.ejemplo.test/despliegue.webm" poster="/p.jpg" ${extra}></video>`;
        document.body.innerHTML = html([slide(ajeno())], 'data-ts-carousel-ambilight="live"');
        preparar();
        init(document);
        await vi.advanceTimersByTimeAsync(300);
        expect(copiaActiva().querySelector('canvas')).toBeNull();
        document.body.innerHTML = html([slide(ajeno('crossorigin="anonymous"'))], 'data-ts-carousel-ambilight="live"');
        preparar();
        init(document);
        await vi.advanceTimersByTimeAsync(300);
        expect(copiaActiva().querySelector('canvas')).not.toBeNull();
    });

    it('si el video no se deja leer, queda en el póster', async () => {
        vi.useFakeTimers();
        sinReducir();
        document.body.innerHTML = html([slide(video)], 'data-ts-carousel-ambilight="live"');
        preparar({ drawImage: () => { throw new DOMException('tainted', 'SecurityError'); }, globalAlpha: 1 });
        init(document);
        await vi.advanceTimersByTimeAsync(300);
        expect(copiaActiva().querySelector('canvas')).toBeNull();
        expect(copiaActiva().querySelector('img')).not.toBeNull();
    });

    it('muestreable: mismo origen, blob o crossorigin sí; otro origen no', () => {
        const v = (attrs: Record<string, string>) => Object.assign(document.createElement('video'), {}) && Object.entries(attrs).reduce((el, [k, val]) => (el.setAttribute(k, val), el), document.createElement('video'));
        expect(muestreable(v({ src: '/a.webm' }))).toBe(true);
        expect(muestreable(v({ src: `${location.origin}/a.webm` }))).toBe(true);
        expect(muestreable(v({ src: 'https://otro.test/a.webm' }))).toBe(false);
        expect(muestreable(v({ src: 'https://otro.test/a.webm', crossorigin: '' }))).toBe(true);
        expect(muestreable(v({}))).toBe(false);
    });
});

/**
 * Anota todo `<video>`, `<audio>`, `<iframe>`, `<object>`, `<embed>`, `<source>` o `<track>` que se cree por JS (clonado, importado o
 * nuevo), y todo elemento clonado o importado de una diapositiva del documento (la copia los crea nuevos: un clon arrastra el `is` dado
 * por código y un árbol en sombra clonable).
 */
function vigilarMedios() {
    const MEDIOS = 'video, audio, iframe, object, embed, source, track';
    const creados: Element[] = [];
    const clonados: string[] = [];
    const clonar = Node.prototype.cloneNode;
    const importar = Document.prototype.importNode;
    const crear = Document.prototype.createElement;
    const crearNS = Document.prototype.createElementNS;
    const anotar = (c: Node) => {
        if (c instanceof Element) creados.push(...(c.matches(MEDIOS) ? [c] : []), ...c.querySelectorAll(MEDIOS));
        else if (c instanceof DocumentFragment) creados.push(...c.querySelectorAll(MEDIOS));
    };
    const deDiapositiva = (n: Node, c: Node) => {
        if (c instanceof Element && n.isConnected && (n.parentElement ?? (n as Element)).closest?.('[data-ts-carousel-slide]')) clonados.push(c.localName);
    };
    Node.prototype.cloneNode = function (this: Node, profundo?: boolean) {
        const c = clonar.call(this, profundo);
        deDiapositiva(this, c);
        anotar(c);
        return c;
    };
    Document.prototype.importNode = function <T extends Node>(this: Document, n: T, profundo?: boolean): T {
        const c = importar.call(this, n, profundo) as T;
        deDiapositiva(n, c);
        anotar(c);
        return c;
    };
    Document.prototype.createElement = function (this: Document, ...a: Parameters<Document['createElement']>) {
        const c = crear.apply(this, a);
        anotar(c);
        return c;
    } as Document['createElement'];
    Document.prototype.createElementNS = function (this: Document, ...a: [string | null, string]) {
        const c = crearNS.apply(this, a);
        anotar(c);
        return c;
    } as Document['createElementNS'];
    return {
        creados,
        clonados,
        soltar() {
            Node.prototype.cloneNode = clonar;
            Document.prototype.importNode = importar;
            Document.prototype.createElement = crear;
            Document.prototype.createElementNS = crearNS;
        },
    };
}

describe('Carousel con ambilight (Core): la copia no carga ni envía nada', () => {
    it('dentro de un formulario, los campos de la copia no se validan, no se envían y no están en `form.elements`', async () => {
        const campos = slide('<form class="ts flex" id="interno"><label>Proyecto <input name="proyecto" required pattern="[a-z]+" minlength="3"></label><textarea name="nota" required></textarea><select name="entorno" required><option value="">Elegir</option><option>Producción</option></select><fieldset><input type="checkbox" name="aviso" checked></fieldset><output name="total">0</output><button type="submit">Desplegar</button></form>');
        const sin = () => {
            const f = document.querySelector('form')!;
            return { valido: f.checkValidity(), datos: [...new FormData(f)], elementos: f.elements.length, formularios: document.forms.length };
        };
        const llenar = () => {
            const f = document.querySelector('form')!;
            (f.querySelector('[name="proyecto"]') as HTMLInputElement).value = 'pagos';
            (f.querySelector('[name="nota"]') as HTMLTextAreaElement).value = 'Listo';
            (f.querySelector('[name="entorno"]') as HTMLSelectElement).value = 'Producción';
        };
        const armar = (atributos: string) => {
            // El formulario de la diapositiva va adentro del de la página sólo en el DOM (el analizador no anida formularios): se arma por partes.
            document.body.innerHTML = `<form id="pagina" action="/enviado"><input name="real" value="ok">${html([slide('<p>Panel de control</p>'), slide('<p>API de pagos</p>')], atributos)}</form>`;
            const tpl = document.createElement('template');
            tpl.innerHTML = campos;
            document.querySelector('[data-ts-carousel-slide]')!.replaceWith(tpl.content);
            init(document);
        };
        armar('');
        llenar();
        const esperado = sin();
        armar('data-ts-carousel-ambilight');
        await tick();
        llenar();
        const copia = copiaActiva();
        expect(copia.querySelector('input, textarea, select')).not.toBeNull();
        expect(sin()).toEqual(esperado);
        expect(esperado.valido).toBe(true);
        for (const c of qq('input, textarea, select, button, fieldset, output', copia)) {
            expect((c as HTMLInputElement).form).toBeNull();
            expect(c.hasAttribute('required')).toBe(false);
        }
        // El formulario de la diapositiva queda como un bloque con sus clases: no suma un formulario a la página.
        expect(copia.querySelector('form')).toBeNull();
        expect(copia.querySelector('.ts.flex')).not.toBeNull();
        expect(qq('input, textarea, select', copia).every((c) => c.getAttribute('autocomplete') === 'off')).toBe(true);
    });

    it('un video, un audio o un iframe de la diapositiva no llegan a existir en la copia, ni siquiera un instante', async () => {
        const v = vigilarMedios();
        try {
            montar([
                slide('<video src="/ejemplos/carousel/despliegue.webm" poster="/ejemplos/carousel/despliegue-poster.jpg" autoplay muted><source src="/v.mp4"><track kind="captions" src="/s.vtt"></video><audio src="/a.mp3" autoplay></audio>'),
                slide('<iframe src="https://example.com/embed" title="Video"></iframe><object data="/x.pdf"></object><embed src="/x.swf"><picture><source srcset="/grande.png"><img src="/chica.png" alt="Panel"></picture>'),
            ]);
            q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
            await tick();
            expect(qq(COPIA)).toHaveLength(2);
            // Los únicos medios son los de la diapositiva (los creó el analizador, no la copia).
            expect(v.creados.map((m) => m.tagName)).toEqual([]);
        } finally {
            v.soltar();
        }
    });

    it('una imagen se copia con la dirección que eligió la original, sin `srcset` ni `loading`; si todavía no eligió, espera a que cargue', async () => {
        document.body.innerHTML = html([
            slide('<img src="/chica.png" srcset="/chica.png 1x, /grande.png 2x" alt="Panel"><img src="/lenta.png" srcset="/lenta.png 1x, /lenta-2x.png 2x" loading="lazy" alt="Pagos"><picture><source srcset="/arte.webp" type="image/webp"><img src="/arte.png" alt="Arte"></picture>'),
        ]);
        const [elegida, perezosa] = qq('[data-ts-carousel-slide] img');
        Object.defineProperty(elegida, 'currentSrc', { value: 'http://localhost:3000/grande.png', configurable: true });
        init(document);
        const [a, b, c] = qq('img', copiaActiva());
        expect(a.getAttribute('src')).toBe('http://localhost:3000/grande.png');
        for (const img of [a, b, c]) {
            expect(img.hasAttribute('srcset')).toBe(false);
            expect(img.hasAttribute('loading')).toBe(false);
        }
        expect(copiaActiva().querySelector('source')).toBeNull();
        // La perezosa y la del `<picture>` todavía no eligieron: la copia no pide nada hasta que la original carga.
        expect(b.hasAttribute('src')).toBe(false);
        expect(c.hasAttribute('src')).toBe(false);
        Object.defineProperty(perezosa, 'currentSrc', { value: 'http://localhost:3000/lenta-2x.png', configurable: true });
        perezosa.dispatchEvent(new Event('load'));
        expect(b.getAttribute('src')).toBe('http://localhost:3000/lenta-2x.png');
    });

    it('guiones, estilos y enlaces de la diapositiva no se copian (ya valen para la página)', () => {
        montar([slide('<link rel="stylesheet" href="/extra.css"><style>.x{}</style><script>window.__copiado = true</script><noscript><img src="/n.png" alt=""></noscript><template><video src="/t.webm"></video></template><p>Despliegue completado.</p>')]);
        const copia = copiaActiva();
        expect(copia.querySelector('link, style, script, noscript, template')).toBeNull();
        expect(copia.textContent).toContain('Despliegue completado.');
    });

    it('un elemento personalizado (con guion o con `is`) no se crea en la copia: queda el color o el póster de la diapositiva, con su caja', () => {
        const w = window as unknown as { __ctor: number };
        w.__ctor = 0;
        if (!customElements.get('x-reproductor-core')) {
            customElements.define('x-reproductor-core', class extends HTMLElement { constructor() { super(); w.__ctor++; } });
            customElements.define('x-boton-core', class extends HTMLButtonElement { constructor() { super(); w.__ctor++; } }, { extends: 'button' });
        }
        document.body.innerHTML = html([
            slide('<p>Panel de control</p><x-reproductor-core class="ts w-full"></x-reproductor-core><button is="x-boton-core" type="button">Desplegar</button>'),
            slide('<x-reproductor-core></x-reproductor-core>', 'data-ts-carousel-ambilight-poster="/ejemplos/carousel/panel.svg"'),
        ]);
        const [rep] = qq('[data-ts-carousel-slide] x-reproductor-core');
        rep.getBoundingClientRect = () => ({ width: 48, height: 24, x: 0, y: 0, top: 0, left: 0, right: 48, bottom: 24, toJSON() {} });
        expect(w.__ctor).toBe(3);
        init(document);
        let copia = copiaActiva();
        // Ni el autónomo ni el nativo con `is` se construyen otra vez.
        expect(w.__ctor).toBe(3);
        expect(copia.querySelector('x-reproductor-core, [is]')).toBeNull();
        const [bloque, boton] = qq('[data-carousel-ambilight-color]', copia);
        expect(bloque.className).toBe('ts w-full');
        expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-ratio')).toBe('2');
        expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-width')).toBe('48px');
        // Sin caja no ocupa lugar.
        expect(boton.style.getPropertyValue('--ts-carousel-ambilight-width')).toBe('0px');
        expect(copia.textContent).toContain('Panel de control');
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        return tick().then(() => {
            copia = copiaActiva();
            expect(w.__ctor).toBe(3);
            const img = q<HTMLImageElement>('img', copia);
            expect(img.getAttribute('src')).toBe('/ejemplos/carousel/panel.svg');
            expect(copia.querySelector('x-reproductor-core')).toBeNull();
        });
    });

    it('nada de la copia ejecuta, recarga ni avisa: sin guiones de SVG, `<base>`, `<meta>`, atributos `on*`, `ping` ni `attributionsrc`; sin `autofocus`, `contenteditable` ni `name` de un `<details>` (cerraría el original)', () => {
        montar([
            slide('<svg width="20" height="20"><script>window.__svg = true</script><image href="/ejemplos/carousel/panel.svg" width="20" height="20" onload="window.__carga = true"/></svg><base href="/otra/"><meta http-equiv="refresh" content="0"><a href="/p" ping="/rastreo" attributionsrc="/atribucion" onclick="x()">Despliegues</a><img src="/chica.png" alt="" attributionsrc="/atribucion" onerror="x()"><details name="grupo" open><summary>Uno</summary>a</details><input autofocus><div contenteditable>editable</div><div popover>Menú</div><marquee onstart="x()">Novedades</marquee>'),
        ]);
        const copia = copiaActiva();
        expect(copia.querySelector('script, base, meta')).toBeNull();
        expect(copia.querySelector('svg image')).not.toBeNull();
        expect(copia.querySelector('[autofocus], [contenteditable], [name], [popovertarget]')).toBeNull();
        expect(copia.querySelector('details')!.open).toBe(true);
        expect(copia.contains(document.activeElement)).toBe(false);
        for (const el of qq('*', copia)) expect([...el.attributes].map((a) => a.name).filter((n) => /^on|^ping$|^attributionsrc$/.test(n))).toEqual([]);
    });

    it('el marcado de Alpine, Vue y htmx no tira abajo la copia: sus directivas no viajan (tampoco con el prefijo `data-x-`), `class`, `style`, `xlink:href`, el `cloak` y `data-v-` sí', async () => {
        montar([
            slide('<p>Panel de control</p>'),
            slide('<div class="ts card" style="color: red" x-on:click="abrir = true" x-bind:style="s" :class="{ activo }" @click="x()" hx-on:click="y()" data-hx-get="/x" v-on:click.prevent="z()" wire:click="w" data-x-data="{ n: 0 }" data-x-init="n++" x-cloak data-x-cloak v-cloak data-v-7ba5bd90 data-valor="7"><h3>API de pagos</h3><svg width="4" height="4"><use xlink:href="#ico"/></svg></div>'),
        ]);
        const errores: unknown[] = [];
        const alError = (e: ErrorEvent) => errores.push(e.error);
        window.addEventListener('error', alError);
        try {
            q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
            await tick();
            const copia = copiaActiva();
            expect(copia.textContent).toContain('API de pagos');
            const card = copia.querySelector<HTMLElement>('.ts.card')!;
            expect([...card.attributes].map((a) => a.name).sort()).toEqual(['class', 'data-v-7ba5bd90', 'data-valor', 'data-x-cloak', 'style', 'v-cloak', 'x-cloak']);
            expect(card.style.color).toBe('red');
            expect(copia.querySelector('use')!.getAttributeNS('http://www.w3.org/1999/xlink', 'href')).toBe('#ico');
            expect(errores).toEqual([]);
        } finally {
            window.removeEventListener('error', alError);
        }
    });

    it('la proporción del bloque de color se mide después del maquetado y sigue a la caja de lo que reemplaza', async () => {
        const RO = globalThis.ResizeObserver;
        const observadores: { cb: ResizeObserverCallback; nodos: Element[] }[] = [];
        globalThis.ResizeObserver = class {
            nodos: Element[] = [];
            constructor(cb: ResizeObserverCallback) {
                observadores.push({ cb, nodos: this.nodos });
            }
            observe(n: Element) {
                this.nodos.push(n);
            }
            unobserve() {}
            disconnect() {
                this.nodos.length = 0;
            }
        } as unknown as typeof ResizeObserver;
        try {
            document.body.innerHTML = html([slide('<iframe class="ts w-full" src="https://example.com/embed" title="Video" width="560" height="315"></iframe>')]);
            const marco = q('[data-ts-carousel-slide] iframe');
            let ancho = 1196;
            marco.getBoundingClientRect = () => ({ width: ancho, height: 315 }) as DOMRect;
            init(document);
            const bloque = q(`${COPIA}.is-active [data-carousel-ambilight-color]`);
            const del = observadores.find((o) => o.nodos.includes(marco));
            expect(del).toBeDefined();
            ancho = 1260;
            del!.cb([{ target: marco } as unknown as ResizeObserverEntry], {} as ResizeObserver);
            expect(bloque.style.getPropertyValue('--ts-carousel-ambilight-ratio')).toBe('4');
        } finally {
            globalThis.ResizeObserver = RO;
        }
    });

    it('si el carrusel sale del documento y vuelve, el resplandor se arma de nuevo y sigue a la diapositiva', async () => {
        const raiz = montar(proyectos);
        const padre = raiz.parentElement!;
        raiz.remove();
        // La raíz fuera del documento se suelta (lo dispara cualquier aviso: acá, la pestaña).
        document.dispatchEvent(new Event('visibilitychange'));
        expect(raiz.querySelector(CAPA)).toBeNull();
        padre.append(raiz);
        await tick();
        expect(q(CAPA, raiz).nextElementSibling).toBe(q('[data-ts-carousel-track]', raiz));
        expect(copiaActiva().textContent).toContain('Panel de control');
        raiz.setAttribute('data-ts-carousel-index', '1');
        await tick();
        expect(copiaActiva().textContent).toContain('API de pagos');
    });

    it('ningún elemento de la copia sale de clonar o importar la diapositiva: cada uno se crea nuevo', async () => {
        const v = vigilarMedios();
        try {
            montar([slide('<div class="ts card"><h3>Panel</h3><svg width="4" height="4"><rect width="4" height="4"/></svg><input value="a"><select><option>x</option></select></div>'), ...proyectos]);
            q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
            await tick();
            expect(copiaActiva().querySelector('h3, input')).not.toBeNull();
            expect(v.clonados).toEqual([]);
        } finally {
            v.soltar();
        }
    });

    it('un elemento con su árbol en sombra (abierto, clonable o no) queda en el color o el póster: ni la sombra ni lo que trae llegan a la copia', async () => {
        const v = vigilarMedios();
        try {
            montar([slide('<p>Panel de control</p>'), slide('<p>API de pagos</p>', 'data-ts-carousel-ambilight-poster="/ejemplos/carousel/panel.svg"')]);
            const [s0, s1] = qq('[data-ts-carousel-slide]');
            const anfitrion = (s: HTMLElement, clonable: boolean) => {
                const h = document.createElement('div');
                h.className = 'ts w-full';
                h.attachShadow({ mode: 'open', clonable } as ShadowRootInit).innerHTML = '<video src="/ejemplos/carousel/despliegue.webm" autoplay muted></video><slot></slot>';
                h.append('luz');
                s.append(h);
            };
            anfitrion(s0, true);
            anfitrion(s0, false);
            anfitrion(s1, true);
            const antes = v.creados.length;
            q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
            await tick();
            let copia = copiaActiva();
            expect(q<HTMLImageElement>('img', copia).getAttribute('src')).toBe('/ejemplos/carousel/panel.svg');
            q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '0');
            await tick();
            copia = copiaActiva();
            expect(qq('[data-carousel-ambilight-color]', copia).map((b) => b.className)).toEqual(['ts w-full', 'ts w-full']);
            expect(qq('*', copia).filter((e) => e.shadowRoot)).toEqual([]);
            expect(copia.textContent).not.toContain('luz');
            expect(v.creados.length).toBe(antes);
        } finally {
            v.soltar();
        }
    });

    it('un nativo personalizado creado por código (`is` sin el atributo) no se construye otra vez en la copia', async () => {
        const w = window as unknown as { __ctorIs: number };
        w.__ctorIs = 0;
        if (!customElements.get('x-boton-is-core')) customElements.define('x-boton-is-core', class extends HTMLButtonElement { constructor() { super(); w.__ctorIs++; } }, { extends: 'button' });
        montar([slide('<p>Panel de control</p>'), slide('<p>API de pagos</p>')]);
        const b = document.createElement('button', { is: 'x-boton-is-core' });
        b.type = 'button';
        b.textContent = 'Desplegar';
        q('[data-ts-carousel-slide]:nth-child(2)').append(b);
        expect(b.hasAttribute('is')).toBe(false);
        expect(w.__ctorIs).toBe(1);
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        await tick();
        const copia = copiaActiva();
        expect(w.__ctorIs).toBe(1);
        expect(copia.textContent).toContain('API de pagos');
        expect(copia.querySelector('button')).toBeNull();
        expect(qq('[data-carousel-ambilight-color]', copia)).toHaveLength(1);
    });

    it('los campos de la copia muestran lo que muestra el original: valor, marca, opción elegida', async () => {
        montar([slide('<p>Panel de control</p>'), slide('<input value="inicial"><input type="checkbox" checked><input type="checkbox" class="a-medias"><input type="radio" name="r" value="1"><textarea>nota inicial</textarea><select><option selected>Uno</option><option>Dos</option><option>Tres</option></select><select multiple><option>a</option><option selected>b</option><option>c</option></select><input type="file">')]);
        const s1 = qq('[data-ts-carousel-slide]')[1];
        const [texto, marcada, aMedias, radio] = qq('input', s1) as HTMLInputElement[];
        texto.value = 'escrito';
        marcada.checked = false;
        aMedias.indeterminate = true;
        radio.checked = true;
        q<HTMLTextAreaElement>('textarea', s1).value = 'nota escrita';
        const [uno, varios] = qq('select', s1) as HTMLSelectElement[];
        uno.value = 'Tres';
        varios.options[0].selected = true;
        q('[data-ts-carousel]').setAttribute('data-ts-carousel-index', '1');
        await tick();
        const copia = copiaActiva();
        const [cTexto, cMarcada, cAMedias, cRadio, cArchivo] = qq('input', copia) as HTMLInputElement[];
        expect(cTexto.value).toBe('escrito');
        expect(cTexto.getAttribute('value')).toBe('inicial');
        expect([cMarcada.checked, cAMedias.indeterminate, cRadio.checked]).toEqual([false, true, true]);
        expect(cArchivo.value).toBe('');
        expect(q<HTMLTextAreaElement>('textarea', copia).value).toBe('nota escrita');
        const [cUno, cVarios] = qq('select', copia) as HTMLSelectElement[];
        expect(cUno.value).toBe('Tres');
        expect([...cVarios.selectedOptions].map((o) => o.value)).toEqual(['a', 'b']);
    });
});
