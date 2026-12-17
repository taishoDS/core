// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { P, partes } from './dom';
import { prefersReducedMotion } from './movimiento';
import { setVars, type TsVars } from './vars';
import { acotar, porVista } from './logica/carousel';

/**
 * Ambilight del Carousel (`data-ts-carousel-ambilight`): detrás del riel va una copia desenfocada y saturada de la diapositiva a la
 * vista (la misma copia que `CardMedia`, siempre visible y sin el pulso al pasar el puntero). Con una imagen se copia la imagen; con otro contenido, la diapositiva entera. La copia
 * no se enfoca ni se lee (`inert` y `aria-hidden`), no repite ids ni nombres de campo, no trae los atributos `data-ts-*` (el Core no
 * la inicializa) y no ejecuta, reproduce ni pide nada que la diapositiva no haya pedido ya: se arma nodo por nodo, cada elemento
 * creado de nuevo (nunca clonado), y lo que podría hacerlo no llega a crearse. El `<video>`, el `iframe`, los elementos
 * personalizados (un nombre con guion, o un nativo con `is`: su constructor correría otra vez) y los que tienen un árbol en sombra
 * quedan en el póster de la diapositiva (si no, el del video, y si no, un color) con la caja del original; los guiones, el `<audio>`
 * y los atributos `on*` no se copian. Una imagen se copia con la dirección que la original ya eligió (`currentSrc`), sin `srcset` ni
 * `loading`. Los campos de la copia quedan sin formulario (`form=""`): no se validan, no se
 * envían y no están en `form.elements`.
 *
 * Con `data-ts-carousel-ambilight="live"` el video de la diapositiva a la vista se muestrea en un `<canvas>` chico y su color se
 * funde cada cuadro. Sólo para video del mismo origen o con `crossorigin` (CORS); se pausa fuera de la vista o con la pestaña
 * oculta, y con `prefers-reduced-motion` no arranca (queda el póster). Es otro módulo del Core: sólo carga con ese atributo.
 */

const AMBILIGHT = `${P}carousel-ambilight`;
const POSTER = `${P}carousel-ambilight-poster`;
const COLOR = `${P}carousel-ambilight-color`;
/** Ancho del lienzo del modo en vivo, en px: una muestra de color, no una imagen (el desenfoque la funde). */
const LIENZO_PX = 32;
/** Cada cuántos ms se toma un cuadro, y cuánto pesa el nuevo sobre lo ya dibujado (el color se funde, no salta). */
const CADA_MS = 100;
const PESO_DEL_CUADRO = 0.4;
/** Cuánto vive la copia que sale mientras entra la nueva (el fundido de CSS dura menos). */
const SALIDA_MS = 1200;

/** Atributos que la copia no hereda: ids, nombres de campo y referencias (duplicarían las de la diapositiva), orden de tabulación, acciones, las restricciones de un campo y los avisos a terceros (`ping`, `attributionsrc`…). */
const SIN_COPIAR = new Set('id name form for list accesskey autofocus tabindex contenteditable popovertarget commandfor command role required pattern minlength maxlength ping attributionsrc sharedstoragewritable browsingtopics'.split(' '));
/** Lo que no se copia: guiones, estilos, enlaces y `<base>` (ya valen para toda la página), sonido y las fuentes de un medio o de un `<picture>`. */
const SE_QUITA = 'script, noscript, template, style, link, meta, base, audio, source, track';
/** Lo que se reemplaza por un póster o un color: nada que cargue o reproduzca por su cuenta. */
const SE_REEMPLAZA = 'video, iframe, embed, object, canvas';
/** Los controles de la copia quedan sin formulario: `form=""` no nombra a ninguno. */
const CONTROLES = 'button, fieldset, input, output, select, textarea';
/** De una imagen no se copian las fuentes: la copia toma la que la original ya eligió. */
const FUENTES_DE_IMAGEN = new Set(['src', 'srcset', 'sizes', 'loading']);
const HTML = 'http://www.w3.org/1999/xhtml';
/**
 * Lo que no se crea en la copia porque trae código o un árbol propio: un elemento personalizado (guion en el nombre, o un nativo con
 * `is`, escrito en el atributo o dado al crearlo por código) correría su constructor otra vez, y un árbol en sombra que se ve
 * (`shadowRoot`) traería sus propios medios y elementos. Uno cerrado no se ve, pero tampoco viaja: la copia se crea, no se clona.
 */
const personalizado = (o: Element) =>
    o.namespaceURI === HTML &&
    (o.localName.includes('-') || o.hasAttribute('is') || !!o.shadowRoot || !!globalThis.customElements?.getName?.(o.constructor as CustomElementConstructor));

interface Par {
    video: HTMLVideoElement;
    /** El póster (o el color) que ocupa su lugar en la copia. */
    sustituto: HTMLElement;
    lienzo?: HTMLCanvasElement;
    contexto?: CanvasRenderingContext2D | null;
    /** Último instante de video dibujado. */
    visto?: number;
}

interface Estado {
    capa: HTMLElement;
    clave: string;
    vivo: boolean;
    fuera: boolean;
    pares: Par[];
    reloj?: ReturnType<typeof setInterval>;
    /** Mide las cajas que dan la proporción de los bloques de color de la copia a la vista, después de cada maquetado. */
    medida?: ResizeObserver;
    observadores: { disconnect(): void }[];
}

const estados = new WeakMap<HTMLElement, Estado>();
const vivas = new Set<HTMLElement>();
let globales = false;

/** Un video se muestrea si es del mismo origen que la página o si pidió CORS (`crossorigin`): si no, queda en el póster. */
export function muestreable(video: HTMLVideoElement): boolean {
    if (video.hasAttribute('crossorigin')) return true;
    const url = video.currentSrc || video.getAttribute('src') || video.querySelector('source')?.getAttribute('src') || '';
    if (!url) return false;
    try {
        return new URL(url, document.baseURI).origin === location.origin;
    } catch {
        return false;
    }
}

/**
 * La caja de lo que se reemplaza: su proporción (si se ve, la de su caja; si no, la de `width` y `height`; sin ninguna, la que pone
 * el CSS, 16/9) y, para un elemento personalizado, también su ancho: puede ser el de un ícono y no el de la diapositiva.
 */
function caja(o: HTMLElement): TsVars {
    const r = o.getBoundingClientRect();
    const w = r.width > 0 && r.height > 0 ? r.width : Number(o.getAttribute('width'));
    const h = r.width > 0 && r.height > 0 ? r.height : Number(o.getAttribute('height'));
    return {
        '--ts-carousel-ambilight-ratio': w > 0 && h > 0 ? Math.round((w / h) * 1000) / 1000 : null,
        // Sin caja (vacío, o `display: contents`) no ocupa lugar en la copia.
        '--ts-carousel-ambilight-width': personalizado(o) ? `${w > 0 ? Math.round(w) : 0}px` : null,
    };
}

function sustituto(o: HTMLElement, poster: string | null, color: string | null): HTMLElement {
    const url = poster || (o instanceof HTMLVideoElement ? o.getAttribute('poster') : null);
    let s: HTMLElement;
    if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        for (const a of ['width', 'height']) if (o.hasAttribute(a)) img.setAttribute(a, o.getAttribute(a)!);
        if (personalizado(o) && !o.hasAttribute('width')) {
            // El póster ocupa la caja del elemento personalizado (un ícono no se vuelve una imagen del ancho de la diapositiva).
            const r = o.getBoundingClientRect();
            img.width = Math.round(r.width);
            img.height = Math.round(r.height);
        }
        s = img;
    } else {
        s = document.createElement('div');
        s.setAttribute('data-carousel-ambilight-color', '');
        setVars(s, { ...caja(o), '--ts-carousel-ambilight-color': color });
    }
    if (o.className) s.className = o.className;
    return s;
}

// Las directivas de Alpine, Vue, htmx y Livewire no viajan: la copia es inerte, su `class` y `style` ya vienen resueltos, y
// Alpine inicializa lo que entra al DOM (un `x-init` correría en la copia; con `Alpine.prefix('data-x-')`, un `data-x-init`: la capa
// lleva `x-ignore`, pero fuera de un `x-data` Alpine no la inicializa y no la respeta). `v-` incluye `v-cloak`, pero no
// `data-v-` (los estilos con alcance de Vue). El `cloak` sí viaja: si la copia se arma antes que el framework, oculta lo mismo.
const DE_FRAMEWORK = /^(?:on|x-|data-x-|:|@|v-|hx-|data-hx-|wire:)/;
const CLOAK = new Set(['x-cloak', 'data-x-cloak', 'v-cloak']);
const seCopia = (a: string) => !SIN_COPIAR.has(a) && !a.startsWith('aria-') && (CLOAK.has(a) || !DE_FRAMEWORK.test(a)) && !a.startsWith(P);

function conAtributos(o: Element, c: Element, salvo?: Set<string>): Element {
    for (const a of o.attributes) {
        if (!seCopia(a.name) || salvo?.has(a.name)) continue;
        // Sin namespace va `setAttribute` (acepta `:` y `@`); un nombre que el navegador rechace se saltea y la copia sigue.
        try {
            if (a.namespaceURI) c.setAttributeNS(a.namespaceURI, a.name, a.value);
            else c.setAttribute(a.name, a.value);
        } catch {
            /* atributo inválido para este documento: no viaja */
        }
    }
    return c;
}

/**
 * La imagen de la copia pide la misma dirección que ya pidió la original: su `src` si no tiene otra fuente, si no la que eligió
 * (`currentSrc`). Si la original todavía no eligió (`loading="lazy"`, o un `srcset` que no resolvió), espera a que cargue.
 */
function imagen(o: HTMLImageElement): HTMLImageElement {
    const img = conAtributos(o, document.createElement('img'), FUENTES_DE_IMAGEN) as HTMLImageElement;
    img.alt = '';
    const directa = !o.hasAttribute('srcset') && o.parentElement?.localName !== 'picture';
    const src = o.getAttribute('src');
    const poner = () => {
        if (!directa) img.src = o.currentSrc;
        else if (src !== null) img.setAttribute('src', src);
    };
    if (o.currentSrc || (directa && o.getAttribute('loading') !== 'lazy')) poner();
    else o.addEventListener('load', poner, { once: true });
    return img;
}

/**
 * Lo de un campo que no es atributo: el valor, la marca y la opción elegida. Va después de los hijos (el texto de un `<textarea>`
 * no pisa el valor) y antes de entrar al padre (la opción llega a su `<select>` ya elegida o no).
 */
function estado(o: Element, c: Element): void {
    if (o instanceof HTMLInputElement) {
        const i = c as HTMLInputElement;
        // Un `type="file"` sólo acepta un valor vacío.
        if (o.type !== 'file' && i.value !== o.value) i.value = o.value;
        i.checked = o.checked;
        i.indeterminate = o.indeterminate;
    } else if (o instanceof HTMLTextAreaElement) (c as HTMLTextAreaElement).value = o.value;
    else if (o instanceof HTMLOptionElement) (c as HTMLOptionElement).selected = o.selected;
}

interface Copia {
    poster: string | null;
    color: string | null;
    vivo: boolean;
    pares: Par[];
    /** Lo reemplazado por un bloque de color y su bloque: la proporción se vuelve a medir con cada maquetado. */
    colores: [HTMLElement, HTMLElement][];
}

/**
 * La copia de un nodo, construida sin clonar el árbol: lo que se quita o se reemplaza no llega a crearse (un `<video>` clonado,
 * aunque se descarte enseguida, ya empezó a descargar y en WebKit suena). Ver el comentario del módulo.
 */
function copiarNodo(o: Node, k: Copia): Node | null {
    if (o.nodeType === Node.TEXT_NODE) return document.createTextNode((o as Text).data);
    if (!(o instanceof Element) || o.matches(SE_QUITA)) return null;
    if (o.matches(SE_REEMPLAZA) || personalizado(o)) {
        const s = sustituto(o as HTMLElement, k.poster, k.color);
        if (s.hasAttribute('data-carousel-ambilight-color')) k.colores.push([o as HTMLElement, s]);
        if (k.vivo && o instanceof HTMLVideoElement && muestreable(o)) k.pares.push({ video: o, sustituto: s });
        return s;
    }
    let c: Element;
    if (o instanceof HTMLImageElement) c = imagen(o);
    else if (o instanceof HTMLFormElement) c = conAtributos(o, document.createElement('div'));
    // Se crea nuevo, nunca clonado: un clon arrastra lo que no es atributo (el `is` dado por código, un árbol en sombra clonable).
    else c = conAtributos(o, document.createElementNS(o.namespaceURI, o.localName));
    if (c.matches(CONTROLES)) {
        c.setAttribute('form', '');
        if (c.matches('input, select, textarea')) c.setAttribute('autocomplete', 'off');
    }
    for (const h of o.childNodes) {
        const ch = copiarNodo(h, k);
        if (ch) c.append(ch);
    }
    estado(o, c);
    return c;
}

function copiaDe(fuentes: HTMLElement[], vivo: boolean): { copia: HTMLElement; pares: Par[]; colores: [HTMLElement, HTMLElement][] } {
    const copia = document.createElement('div');
    copia.setAttribute('data-carousel-ambilight-copy', '');
    const pares: Par[] = [];
    const colores: [HTMLElement, HTMLElement][] = [];
    for (const f of fuentes) {
        const clon = copiarNodo(f, { poster: f.getAttribute(POSTER), color: f.getAttribute(COLOR), vivo, pares, colores });
        if (clon) copia.append(clon);
    }
    return { copia, pares, colores };
}

/** La proporción (y el ancho) de cada bloque de color sigue a la caja de lo que reemplaza: se mide después del maquetado, no en el momento de copiar. */
function medir(e: Estado, colores: [HTMLElement, HTMLElement][]): void {
    e.medida?.disconnect();
    e.medida = undefined;
    if (colores.length === 0 || typeof ResizeObserver === 'undefined') return;
    const de = new Map(colores);
    e.medida = new ResizeObserver((entradas) => {
        for (const en of entradas) {
            const s = de.get(en.target as HTMLElement);
            if (s) setVars(s, caja(en.target as HTMLElement));
        }
    });
    for (const [o] of colores) e.medida.observe(o);
}

/** La copia nueva entra con un fundido mientras la anterior sale; una que todavía salía se va de una vez. */
function entrar(e: Estado, copia: HTMLElement): void {
    for (const c of [...e.capa.children]) {
        if (c.classList.contains('is-leaving')) {
            c.remove();
            continue;
        }
        c.classList.remove('is-active');
        c.classList.add('is-leaving');
        setTimeout(() => c.remove(), SALIDA_MS);
    }
    e.capa.append(copia);
    void copia.offsetWidth;
    copia.classList.add('is-active');
}

/** Sin diapositivas (o mientras cargan, `aria-busy`) la capa sale del marcado: no queda un nodo vacío. */
function vaciar(e: Estado): void {
    parar(e);
    medir(e, []);
    e.capa.remove();
    e.capa.replaceChildren();
    e.pares = [];
    e.clave = '';
}

/** El póster vuelve a su lugar (con `prefers-reduced-motion`, o si el muestreo no se pudo). */
function alPoster(p: Par): void {
    if (p.lienzo?.isConnected) p.lienzo.replaceWith(p.sustituto);
    p.lienzo = undefined;
    p.contexto = undefined;
    p.visto = undefined;
}

function muestrear(e: Estado): void {
    for (const p of e.pares) {
        const v = p.video;
        if (v.readyState < 2 || !v.videoWidth || p.visto === v.currentTime || p.contexto === null) continue;
        if (!p.lienzo) {
            p.lienzo = document.createElement('canvas');
            p.lienzo.width = LIENZO_PX;
            p.lienzo.height = Math.max(1, Math.round((LIENZO_PX * v.videoHeight) / v.videoWidth));
            if (p.sustituto.className) p.lienzo.className = p.sustituto.className;
            p.contexto = p.lienzo.getContext('2d');
        }
        const c = p.contexto;
        if (!c) continue;
        try {
            c.globalAlpha = p.visto === undefined ? 1 : PESO_DEL_CUADRO;
            c.drawImage(v, 0, 0, p.lienzo.width, p.lienzo.height);
        } catch {
            // Un video que no se deja leer: queda en el póster.
            p.contexto = null;
            continue;
        }
        p.visto = v.currentTime;
        if (!p.lienzo.isConnected && p.sustituto.isConnected) p.sustituto.replaceWith(p.lienzo);
    }
}

function parar(e: Estado): void {
    clearInterval(e.reloj);
    e.reloj = undefined;
}

/** Corre sólo con el modo en vivo, a la vista, con la pestaña visible y sin `prefers-reduced-motion`; si no, queda lo último dibujado (o el póster). */
function arrancar(e: Estado): void {
    parar(e);
    if (prefersReducedMotion()) {
        for (const p of e.pares) alPoster(p);
        return;
    }
    if (!e.vivo || e.fuera || document.hidden || e.pares.length === 0) return;
    muestrear(e);
    e.reloj = setInterval(() => muestrear(e), CADA_MS);
}

function pintar(raiz: HTMLElement, e: Estado): void {
    const riel = partes(raiz, 'carousel', 'track')[0];
    const slides = partes(raiz, 'carousel', 'slide');
    if (!riel || slides.length === 0 || raiz.getAttribute('aria-busy') === 'true') return vaciar(e);
    if (!e.capa.isConnected) riel.before(e.capa);
    const cs = getComputedStyle(riel);
    const util = riel.clientWidth - (parseFloat(cs.paddingInlineStart) || 0) - (parseFloat(cs.paddingInlineEnd) || 0);
    const vista = Math.min(porVista(util, slides[0].offsetWidth), slides.length);
    const indice = acotar(Number(raiz.getAttribute(`${P}carousel-index`)) || 0, slides.length, vista);
    const clave = `${indice}:${vista}:${e.vivo}`;
    if (clave === e.clave) return arrancar(e);
    parar(e);
    for (const p of e.pares) alPoster(p);
    e.clave = clave;
    const { copia, pares, colores } = copiaDe(slides.slice(indice, indice + vista), e.vivo);
    e.pares = pares;
    medir(e, colores);
    entrar(e, copia);
    arrancar(e);
}

function destruir(raiz: HTMLElement, e: Estado): void {
    parar(e);
    medir(e, []);
    for (const o of e.observadores) o.disconnect();
    e.observadores = [];
    e.capa.remove();
    vivas.delete(raiz);
    estados.delete(raiz);
}

function escucharGlobal(): void {
    if (globales || typeof document === 'undefined') return;
    globales = true;
    const revisar = () => {
        for (const r of vivas) {
            const e = estados.get(r);
            if (!e) continue;
            if (!r.isConnected) destruir(r, e);
            else arrancar(e);
        }
    };
    document.addEventListener('visibilitychange', revisar);
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', revisar);
}

function conectar(raiz: HTMLElement, e: Estado): void {
    const alCambiar = () => (raiz.isConnected ? pintar(raiz, e) : destruir(raiz, e));
    const riel = partes(raiz, 'carousel', 'track')[0];
    if (typeof MutationObserver !== 'undefined') {
        // El índice lo escribe el Carousel al navegar; `aria-busy`, mientras carga; el atributo propio, si la app lo prende o lo apaga.
        const mo = new MutationObserver((cambios) => {
            if (cambios.some((c) => c.attributeName === AMBILIGHT)) return void preparar(raiz);
            alCambiar();
        });
        mo.observe(raiz, { attributes: true, attributeFilter: [`${P}carousel-index`, 'aria-busy', AMBILIGHT] });
        e.observadores.push(mo);
        if (riel) {
            // Las diapositivas cambiaron: la copia vieja ya no vale aunque el índice sea el mismo.
            const hijos = new MutationObserver(() => {
                e.clave = '';
                alCambiar();
            });
            hijos.observe(riel, { childList: true });
            e.observadores.push(hijos);
        }
    }
    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(alCambiar);
        ro.observe(raiz);
        if (riel) ro.observe(riel);
        e.observadores.push(ro);
    }
    if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver((entradas) => {
            e.fuera = !entradas[entradas.length - 1].isIntersecting;
            arrancar(e);
        });
        io.observe(raiz);
        e.observadores.push(io);
    }
}

export function preparar(raiz: HTMLElement): void {
    let e = estados.get(raiz);
    if (!raiz.hasAttribute(AMBILIGHT)) {
        if (e) destruir(raiz, e);
        return;
    }
    const vivo = raiz.getAttribute(AMBILIGHT) === 'live';
    if (!e) {
        const capa = document.createElement('div');
        capa.setAttribute('data-carousel-ambilight', '');
        capa.setAttribute('aria-hidden', 'true');
        capa.setAttribute('inert', '');
        // Alpine no inicializa nada adentro, con el prefijo de siempre o con `Alpine.prefix('data-x-')`.
        capa.setAttribute('x-ignore', '');
        capa.setAttribute('data-x-ignore', '');
        e = { capa, clave: '', vivo, fuera: false, pares: [], observadores: [] };
        estados.set(raiz, e);
        vivas.add(raiz);
        escucharGlobal();
        conectar(raiz, e);
    }
    e.vivo = vivo;
    pintar(raiz, e);
}

export const ficha = {
    preparar,
};
