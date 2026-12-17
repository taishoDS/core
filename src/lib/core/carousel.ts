// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { P, avisar, contenedor, destinoDe, esRtl, mostrar, partes } from './dom';
import { emitir } from './eventos';
import { prefersReducedMotion } from './movimiento';
import { textoDe } from './textos';
import { setVars } from './vars';
import { acotar, actualDeVisibles, destinoPaso, entranPuntos, inicioDePagina, llenarPlantilla, paginaDe, paginas, plantillaDe, porVista, ultimoInicio } from './logica/carousel';

const TEXTOS = {
    es: {
        carouselPlay: 'Iniciar la rotación automática',
        carouselPause: 'Detener la rotación automática',
        carouselSlide: (n: number, total: number) => `${n} de ${total}`,
        carouselGoTo: (n: number, total: number) => `Diapositiva ${n} de ${total}`,
        buttonLoading: 'Cargando',
    },
    en: {
        carouselPlay: 'Start automatic rotation',
        carouselPause: 'Stop automatic rotation',
        carouselSlide: (n: number, total: number) => `${n} of ${total}`,
        carouselGoTo: (n: number, total: number) => `Slide ${n} of ${total}`,
        buttonLoading: 'Loading',
    },
};

interface Estado {
    /** Índice de la primera diapositiva a la vista (desde 0). */
    indice: number;
    /** Cuántas entran a la vez. */
    vista: number;
    /** La rotación está prendida (lo que decide la persona); las pausas de abajo la suspenden sin apagarla. */
    girando: boolean;
    encima: boolean;
    fuera: boolean;
    /** Destino de un desplazamiento hecho por el Core: hasta llegar, lo que mide el observador no es un gesto de la persona. */
    pendiente: number | null;
    /** Un `scrollend` llegó con el destino sin alinear y el riel no volvió a moverse: al desplazamiento propio lo cortó otro. */
    cortado?: boolean;
    reloj?: ReturnType<typeof setTimeout>;
    seguro?: ReturnType<typeof setTimeout>;
    proporciones: Map<Element, number>;
    io?: IntersectionObserver;
    observadas: Set<Element>;
    plantilla?: string;
    /** El Core ocultó la raíz (cero diapositivas) o le sacó la parada de Tab al riel (una sola): lo deshace si cambia. */
    oculta: boolean;
    sinParada: boolean;
    /** Los observadores de la raíz: se desconectan cuando la raíz sale del documento y se vuelven a crear si vuelve. */
    observadores: { disconnect(): void }[];
    cargaAnunciada?: boolean;
    /** La miniatura que se trajo a la vista por última vez dentro de su tira (sólo se vuelve a traer al cambiar). */
    miniaturaVista?: number;
}

const estados = new WeakMap<HTMLElement, Estado>();
const vivas = new Set<HTMLElement>();
const nombradas = new WeakSet<Element>();
const prefijos = new WeakMap<HTMLElement, string>();
let globales = false;
let grupos = 0;

const diapositivas = (raiz: HTMLElement) => partes(raiz, 'carousel', 'slide');
const puntos = (raiz: HTMLElement) => partes(raiz, 'carousel', 'dot');
/** Las miniaturas (`[data-ts-carousel-thumbs]`): una por diapositiva, las escribe el HTML; el Core no las clona ni las borra. */
const miniaturas = (raiz: HTMLElement) => partes(raiz, 'carousel', 'thumb');
const autoplay = (raiz: HTMLElement): number => {
    const ms = Number(raiz.getAttribute(`${P}carousel-autoplay`));
    return Number.isFinite(ms) && ms > 0 ? ms : 0;
};
/** `data-ts-carousel-peek`: un número son px; otra medida va tal cual. */
const asomo = (raiz: HTMLElement): string | null => {
    const v = raiz.getAttribute(`${P}carousel-peek`)?.trim();
    if (!v) return null;
    return /^\d+(?:\.\d+)?$/.test(v) ? `${v}px` : v;
};
const cargando = (raiz: HTMLElement) => raiz.getAttribute('aria-busy') === 'true';
const bucle = (raiz: HTMLElement) => raiz.hasAttribute(`${P}carousel-loop`) && raiz.getAttribute(`${P}carousel-loop`) !== 'false';

function enfocadoVisible(el: Element): boolean {
    try {
        return el.matches(':focus-visible');
    } catch {
        return true;
    }
}

/** Ids, rol y nombre de cada diapositiva. Lo que el HTML ya trae se respeta; el nombre «2 de 5» lo pone el Core si falta. */
function vincular(raiz: HTMLElement, slides: HTMLElement[]): void {
    let prefijo = prefijos.get(raiz);
    if (!prefijo) prefijos.set(raiz, (prefijo = raiz.id || `ts-carousel-${++grupos}`));
    const unica = slides.length === 1;
    slides.forEach((s, i) => {
        if (!s.id) s.id = `${prefijo}-slide-${i}`;
        // Una sola diapositiva no es una pestaña de nada: ni `tabpanel` ni «1 de 1».
        if (unica) {
            if (s.getAttribute('role') === 'tabpanel') s.removeAttribute('role');
            if (s.getAttribute('aria-roledescription') === 'slide') s.removeAttribute('aria-roledescription');
            if (nombradas.has(s)) {
                s.removeAttribute('aria-label');
                nombradas.delete(s);
            }
            return;
        }
        if (!s.hasAttribute('role')) s.setAttribute('role', 'tabpanel');
        if (!s.hasAttribute('aria-roledescription')) s.setAttribute('aria-roledescription', 'slide');
        if (!s.hasAttribute('aria-label') || nombradas.has(s)) {
            s.setAttribute('aria-label', textoDe(raiz, TEXTOS, 'carouselSlide')(i + 1, slides.length));
            nombradas.add(s);
        }
    });
}

function desplazar(raiz: HTMLElement, indice: number, behavior: ScrollBehavior): void {
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    if (!riel || !diapositivas(raiz)[indice]) return;
    riel.scrollBy?.({ left: desfase(raiz, indice), behavior });
}

/**
 * Cuánto le falta a la diapositiva `indice` para quedar donde la deja el snap (0: alineada). Por diferencia de cajas, no por
 * `scrollLeft` (negativo en RTL): el comienzo de la diapositiva contra el del riel, corrido por `scroll-padding-inline` (el
 * asomo de la vecina y el lugar del anillo de foco).
 */
function desfase(raiz: HTMLElement, indice: number): number {
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    const slide = diapositivas(raiz)[indice];
    if (!riel || !slide) return 0;
    const r = riel.getBoundingClientRect();
    const s = slide.getBoundingClientRect();
    const margen = parseFloat(getComputedStyle(riel).scrollPaddingInlineStart) || 0;
    return esRtl(riel) ? s.right - (r.right - margen) : s.left - (r.left + margen);
}

/**
 * La región `role="status"` dice a qué diapositiva se llegó: el riel no cambia su DOM al desplazarse, así que una región viva
 * sobre él no anunciaría nada. Mientras gira no habla (2.2.2): cambiaría sola cada pocos segundos.
 */
function anunciar(raiz: HTMLElement, e: Estado): void {
    const estado = partes(raiz, 'carousel', 'status')[0] as HTMLElement | undefined;
    if (!estado || e.girando) return;
    const slide = diapositivas(raiz)[e.indice];
    const propio = slide && !nombradas.has(slide) ? slide.getAttribute('aria-label') : null;
    const punto = puntos(raiz)[paginaDe(e.indice, diapositivas(raiz).length, e.vista)] ?? miniaturas(raiz)[e.indice];
    estado.textContent = propio ?? punto?.getAttribute('aria-label') ?? '';
}

function soltarPendiente(e: Estado): void {
    e.pendiente = null;
    clearTimeout(e.seguro);
}

/** Va a `destino`. Devuelve si quedó ahí (`false` si alguien frenó el `ts:change`). */
function irA(raiz: HTMLElement, destino: number, manual: boolean): boolean {
    const e = estados.get(raiz);
    if (!e) return false;
    if (destino === e.indice) return true;
    if (!avisar(raiz, { component: 'carousel', index: destino })) return false;
    e.indice = destino;
    e.pendiente = destino;
    armarSeguro(raiz, e);
    desplazar(raiz, destino, prefersReducedMotion() ? 'auto' : 'smooth');
    if (manual) e.girando = false;
    pintar(raiz);
    anunciar(raiz, e);
    programar(raiz);
    return true;
}

/**
 * De dónde parte «anterior» o «siguiente»: la diapositiva que el observador ve a la vista, si ya informó y no hay un
 * desplazamiento propio en curso; si no, el índice que lleva el Core.
 */
function desde(raiz: HTMLElement, e: Estado): number {
    if (e.pendiente !== null || e.proporciones.size === 0) return e.indice;
    const lista = diapositivas(raiz);
    const visible = actualDeVisibles(lista.map((s) => e.proporciones.get(s) ?? 0));
    return visible === null ? e.indice : acotar(visible, lista.length, e.vista);
}

function programar(raiz: HTMLElement): void {
    const e = estados.get(raiz);
    if (!e) return;
    clearTimeout(e.reloj);
    e.reloj = undefined;
    if (!raiz.isConnected) return desconectar(raiz, e);
    const ms = autoplay(raiz);
    const oculto = typeof document !== 'undefined' && document.hidden;
    const corre = e.girando && ms > 0 && !e.encima && !e.fuera && !oculto && !cargando(raiz) && diapositivas(raiz).length > 1;
    // `is-rotating`: el punto actual se llena en `--ts-carousel-autoplay`. Con movimiento reducido no hay barra (la rotación iniciada a mano sigue).
    raiz.classList.toggle('is-rotating', corre && !prefersReducedMotion());
    setVars(raiz, { '--ts-carousel-autoplay': ms ? `${ms}ms` : null });
    if (!corre) return;
    e.reloj = setTimeout(() => {
        e.reloj = undefined;
        const total = diapositivas(raiz).length;
        const destino = destinoPaso(e.indice, 1, total, e.vista, true);
        if (destino !== null) irA(raiz, destino, false);
        programar(raiz);
    }, ms);
}

/** La raíz salió del documento: se sueltan los observadores y los relojes, y deja de recibir avisos globales. */
function desconectar(raiz: HTMLElement, e: Estado): void {
    clearTimeout(e.reloj);
    clearTimeout(e.seguro);
    e.reloj = undefined;
    for (const o of e.observadores) o.disconnect();
    e.observadores = [];
    e.io = undefined;
    e.observadas.clear();
    e.proporciones.clear();
    vivas.delete(raiz);
}

function rotar(raiz: HTMLElement, girar: boolean): void {
    const e = estados.get(raiz);
    if (!e || e.girando === girar) return;
    e.girando = girar;
    pintar(raiz);
    programar(raiz);
}

function medir(raiz: HTMLElement, e: Estado): void {
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    const primera = diapositivas(raiz)[0];
    if (!riel || !primera) {
        e.vista = 1;
        return;
    }
    const cs = getComputedStyle(riel);
    const util = riel.clientWidth - (parseFloat(cs.paddingInlineStart) || 0) - (parseFloat(cs.paddingInlineEnd) || 0);
    e.vista = porVista(util, primera.offsetWidth);
}

function pintarPuntos(raiz: HTMLElement, e: Estado, cuantas: number, actual: number, ids: string[][]): void {
    const caja = partes(raiz, 'carousel', 'dots')[0] as HTMLElement | undefined;
    let lista = puntos(raiz);
    const modelo = lista[0];
    if (!caja || !modelo) return;
    if (e.plantilla === undefined) {
        const nombre = modelo.getAttribute('aria-label');
        e.plantilla = nombre ? plantillaDe(nombre, 1, lista.length) : '';
    }
    const enfocado = lista.indexOf(document.activeElement as HTMLElement);
    if (lista.length !== cuantas) {
        for (let i = lista.length; i < cuantas; i++) caja.append(modelo.cloneNode(true));
        for (const sobra of lista.slice(Math.max(cuantas, 1))) sobra.remove();
        lista = puntos(raiz);
    }
    lista.forEach((d, i) => {
        const elegido = i === actual;
        d.setAttribute('role', 'tab');
        d.setAttribute('aria-selected', String(elegido));
        d.tabIndex = elegido ? 0 : -1;
        d.setAttribute('aria-controls', (ids[i] ?? []).join(' '));
        d.setAttribute('aria-label', e.plantilla ? llenarPlantilla(e.plantilla, i + 1, cuantas) : textoDe(raiz, TEXTOS, 'carouselGoTo')(i + 1, cuantas));
    });
    // Si el punto enfocado desapareció, el foco pasa al actual (nunca a `body`).
    if (enfocado >= 0 && !lista[enfocado]?.isConnected) lista[actual]?.focus();
}

/** Rol, selección, parada de Tab, panel que controla y nombre de cada miniatura; la elegida es la primera diapositiva a la vista. */
function pintarMiniaturas(raiz: HTMLElement, e: Estado, slides: HTMLElement[]): void {
    const lista = miniaturas(raiz);
    if (!lista.length) return;
    if (e.plantilla === undefined) {
        const nombre = lista[0].getAttribute('aria-label');
        e.plantilla = nombre ? plantillaDe(nombre, 1, lista.length) : '';
    }
    lista.forEach((m, i) => {
        const elegida = i === e.indice;
        m.setAttribute('role', 'tab');
        m.setAttribute('aria-selected', String(elegida));
        m.tabIndex = elegida ? 0 : -1;
        if (slides[i]) m.setAttribute('aria-controls', slides[i].id);
        else m.removeAttribute('aria-controls');
        m.setAttribute('aria-label', e.plantilla ? llenarPlantilla(e.plantilla, i + 1, slides.length) : textoDe(raiz, TEXTOS, 'carouselGoTo')(i + 1, slides.length));
    });
}

/** Trae la miniatura elegida a la vista dentro de su tira, sin mover la página (no `scrollIntoView`). */
function mostrarMiniatura(tira: HTMLElement, m: HTMLElement | undefined): void {
    if (!m || tira.hidden) return;
    const r = tira.getBoundingClientRect();
    const b = m.getBoundingClientRect();
    const cs = getComputedStyle(tira);
    const ini = parseFloat(cs.paddingInlineStart) || 0;
    const fin = parseFloat(cs.paddingInlineEnd) || 0;
    const rtl = esRtl(tira);
    const izq = r.left + (rtl ? fin : ini);
    const der = r.right - (rtl ? ini : fin);
    const delta = b.left < izq ? b.left - izq : b.right > der ? b.right - der : 0;
    if (delta !== 0) tira.scrollBy?.({ left: delta, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function pintar(raiz: HTMLElement): void {
    const e = estados.get(raiz);
    if (!e) return;
    const slides = diapositivas(raiz);
    const total = slides.length;
    const varias = total > 1 && !cargando(raiz);
    e.indice = acotar(e.indice, total, e.vista);
    setVars(raiz, { '--ts-carousel-peek': asomo(raiz) });
    if (raiz.getAttribute(`${P}carousel-index`) !== String(e.indice)) raiz.setAttribute(`${P}carousel-index`, String(e.indice));
    const conRotacion = varias && autoplay(raiz) > 0;
    raiz.classList.toggle('is-paused', !(conRotacion && e.girando));

    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    if (riel) {
        if (!varias && riel.getAttribute('tabindex') === '0') {
            riel.removeAttribute('tabindex');
            e.sinParada = true;
        } else if (varias && e.sinParada) {
            riel.tabIndex = 0;
            e.sinParada = false;
        }
    }

    const controles = partes(raiz, 'carousel', 'controls')[0] as HTMLElement | undefined;
    if (controles) mostrar(controles, varias);
    const play = partes(raiz, 'carousel', 'play')[0] as HTMLElement | undefined;
    if (play) {
        mostrar(play, conRotacion);
        const nombre = e.girando
            ? (raiz.getAttribute(`${P}carousel-pause-label`) ?? textoDe(raiz, TEXTOS, 'carouselPause'))
            : (raiz.getAttribute(`${P}carousel-play-label`) ?? textoDe(raiz, TEXTOS, 'carouselPlay'));
        play.setAttribute('aria-label', nombre);
    }
    const loop = bucle(raiz);
    for (const [boton, paso] of [[partes(raiz, 'carousel', 'prev')[0], -1], [partes(raiz, 'carousel', 'next')[0], 1]] as const) {
        if (!boton) continue;
        if (destinoPaso(e.indice, paso, total, e.vista, loop) === null) boton.setAttribute('aria-disabled', 'true');
        else boton.removeAttribute('aria-disabled');
    }

    const cuantas = paginas(total, e.vista);
    const actual = paginaDe(e.indice, total, e.vista);
    const caja = partes(raiz, 'carousel', 'dots')[0] as HTMLElement | undefined;
    // Con miniaturas la tira se desplaza si no entran: nunca pasa al contador.
    const conMiniaturas = !!caja?.hasAttribute(`${P}carousel-thumbs`);
    const entran = conMiniaturas || entranPuntos(cuantas, raiz.clientWidth);
    const conFocoEnPuntos = !!caja?.contains(document.activeElement);
    const ids = Array.from({ length: cuantas }, (_, p) => {
        const desde = inicioDePagina(p, total, e.vista);
        return slides.slice(desde, desde + e.vista).map((s) => s.id);
    });
    if (conMiniaturas) pintarMiniaturas(raiz, e, slides);
    else pintarPuntos(raiz, e, cuantas, actual, ids);
    if (caja) mostrar(caja, varias && entran);
    if (conMiniaturas && caja && varias && e.miniaturaVista !== e.indice) {
        e.miniaturaVista = e.indice;
        mostrarMiniatura(caja, miniaturas(raiz)[e.indice]);
    }
    const contador = partes(raiz, 'carousel', 'counter')[0] as HTMLElement | undefined;
    if (contador) {
        mostrar(contador, varias && !entran);
        // «3 / 12» se ve y no se lee; el lector oye «Diapositiva 3 de 12», el mismo nombre que tendría el punto.
        if (contador.children.length !== 2) {
            const visible = document.createElement('span');
            visible.setAttribute('aria-hidden', 'true');
            const leido = document.createElement('span');
            leido.className = 'ts sr-only';
            contador.replaceChildren(visible, leido);
        }
        contador.children[0].textContent = `${actual + 1} / ${cuantas}`;
        contador.children[1].textContent = e.plantilla ? llenarPlantilla(e.plantilla, actual + 1, cuantas) : textoDe(raiz, TEXTOS, 'carouselGoTo')(actual + 1, cuantas);
    }
    // Mientras carga, la región de estado lo dice; al terminar, se vacía.
    const estado = partes(raiz, 'carousel', 'status')[0] as HTMLElement | undefined;
    if (estado && cargando(raiz)) {
        estado.textContent = textoDe(raiz, TEXTOS, 'buttonLoading');
        e.cargaAnunciada = true;
    } else if (estado && e.cargaAnunciada) {
        estado.textContent = '';
        e.cargaAnunciada = false;
    }
    if (conFocoEnPuntos && caja?.hidden) riel?.focus();
}

/** Lo que mide el observador: si hay un desplazamiento propio en curso, sólo mira si llegó; si no, lo que se ve es la actual. */
function adoptar(raiz: HTMLElement, e: Estado): void {
    const lista = diapositivas(raiz);
    const actual = actualDeVisibles(lista.map((s) => e.proporciones.get(s) ?? 0));
    if (actual === null) return;
    if (e.pendiente !== null) {
        if (actual === e.pendiente) soltarPendiente(e);
        return;
    }
    if (actual === acotar(e.indice, lista.length, e.vista)) return;
    // Lo movió la persona (el dedo, la rueda, el teclado sobre el riel, el foco que trae una diapositiva a la vista):
    // ya pasó, así que el aviso no se puede frenar.
    emitir(raiz, 'ts:change', { component: 'carousel', index: actual }, false);
    e.indice = actual;
    e.girando = false;
    pintar(raiz);
    anunciar(raiz, e);
    programar(raiz);
}

/**
 * Arma el seguro del desplazamiento propio. Si vence con el riel detenido en otra parte, a ese desplazamiento lo cortó uno
 * de la persona sin dedo ni rueda (la barra, las flechas sobre el riel): manda lo que quedó a la vista, como en cualquier
 * gesto. Si vence con el riel todavía en camino (un desplazamiento suave largo), sólo suelta.
 */
function armarSeguro(raiz: HTMLElement, e: Estado): void {
    clearTimeout(e.seguro);
    e.cortado = false;
    e.seguro = setTimeout(() => {
        const destino = e.pendiente;
        soltarPendiente(e);
        if (destino !== null && e.cortado && Math.abs(desfase(raiz, destino)) > 1) adoptar(raiz, e);
    }, 1500);
}

function observar(raiz: HTMLElement, e: Estado, slides: HTMLElement[]): void {
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    if (!riel || typeof IntersectionObserver === 'undefined') return;
    if (!e.io) {
        e.io = new IntersectionObserver(
            (entradas) => {
                for (const en of entradas) e.proporciones.set(en.target, en.isIntersecting ? en.intersectionRatio : 0);
                adoptar(raiz, e);
            },
            { root: riel, threshold: [0, 0.5, 1] },
        );
        e.observadores.push(e.io);
    }
    for (const s of e.observadas) if (!slides.includes(s as HTMLElement)) { e.io.unobserve(s); e.observadas.delete(s); e.proporciones.delete(s); }
    for (const s of slides) if (!e.observadas.has(s)) { e.io.observe(s); e.observadas.add(s); }
}

function escucharGlobal(): void {
    if (globales || typeof document === 'undefined') return;
    globales = true;
    document.addEventListener('visibilitychange', () => {
        for (const r of vivas) programar(r);
    });
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (ev) => {
            if (ev.matches) for (const r of vivas) rotar(r, false);
        });
    }
}

function escuchar(raiz: HTMLElement, e: Estado): void {
    escucharGlobal();
    // Clic y teclado en la propia raíz, no en el núcleo: los controles y los puntos están ocultos hasta que este módulo carga.
    raiz.addEventListener('click', (ev) => alHacerClick(ev.target as Element));
    raiz.addEventListener('keydown', (ev) => {
        if (alPresionarTecla(ev.target as Element, ev.key)) ev.preventDefault();
    });
    raiz.addEventListener('pointerenter', (ev) => {
        if (ev.pointerType !== 'mouse') return;
        e.encima = true;
        programar(raiz);
    });
    raiz.addEventListener('pointerleave', () => {
        e.encima = false;
        programar(raiz);
    });
    // El foco de teclado adentro la detiene, y no vuelve sola: la persona la retoma con el botón.
    raiz.addEventListener('focusin', (ev) => {
        if (contenedor(ev.target as Element, 'carousel') === raiz && enfocadoVisible(ev.target as Element)) rotar(raiz, false);
    });
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    const gesto = () => soltarPendiente(e);
    riel?.addEventListener('touchstart', gesto, { passive: true });
    riel?.addEventListener('wheel', gesto, { passive: true });
    // Un `scrollend` que llega con el destino sin alinear es de un desplazamiento anterior (pulsaciones seguidas): soltar
    // ahí haría partir el paso siguiente de la diapositiva que todavía está a la vista, y la pulsación se perdería.
    riel?.addEventListener('scrollend', () => {
        if (e.pendiente !== null && Math.abs(desfase(raiz, e.pendiente)) > 1) {
            // Si el riel no vuelve a moverse, no era un aviso atrasado: lo resuelve el seguro.
            e.cortado = true;
            return;
        }
        soltarPendiente(e);
    });
    riel?.addEventListener('scroll', () => (e.cortado = false), { passive: true });
}

/** Los observadores de la raíz: la visibilidad (pausa fuera de la vista), el tamaño (páginas) y los cambios desde la app. */
function conectar(raiz: HTMLElement, e: Estado): void {
    const riel = partes(raiz, 'carousel', 'track')[0] as HTMLElement | undefined;
    if (typeof IntersectionObserver !== 'undefined') {
        const vista = new IntersectionObserver((entradas) => {
            e.fuera = !entradas[entradas.length - 1].isIntersecting;
            programar(raiz);
        });
        vista.observe(raiz);
        e.observadores.push(vista);
    }
    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
            medir(raiz, e);
            pintar(raiz);
        });
        ro.observe(raiz);
        if (riel) ro.observe(riel);
        e.observadores.push(ro);
    }
    if (typeof MutationObserver !== 'undefined') {
        const mo = new MutationObserver((cambios) => {
            let movida = false;
            for (const c of cambios) {
                if (c.attributeName === `${P}carousel-index`) {
                    // Desde la app: desplaza sin avisar con `ts:change`.
                    const v = acotar(Number(raiz.getAttribute(`${P}carousel-index`)), diapositivas(raiz).length, e.vista);
                    if (v === e.indice) continue;
                    e.indice = v;
                    e.pendiente = v;
                    armarSeguro(raiz, e);
                    desplazar(raiz, v, prefersReducedMotion() ? 'auto' : 'smooth');
                    movida = true;
                } else if (c.attributeName === `${P}carousel-peek`) {
                    setVars(raiz, { '--ts-carousel-peek': asomo(raiz) });
                    medir(raiz, e);
                } else if (c.attributeName === `${P}carousel-autoplay`) {
                    e.girando = autoplay(raiz) > 0 && !prefersReducedMotion();
                }
            }
            pintar(raiz);
            if (movida) anunciar(raiz, e);
            programar(raiz);
        });
        mo.observe(raiz, { attributes: true, attributeFilter: [`${P}carousel-index`, `${P}carousel-autoplay`, `${P}carousel-loop`, `${P}carousel-peek`, 'aria-busy'] });
        e.observadores.push(mo);
        if (riel) {
            const hijos = new MutationObserver(() => preparar(raiz));
            hijos.observe(riel, { childList: true });
            e.observadores.push(hijos);
        }
    }
}

export function preparar(raiz: HTMLElement): void {
    let e = estados.get(raiz);
    const nuevo = !e;
    if (!e) {
        e = { indice: 0, vista: 1, girando: false, encima: false, fuera: false, pendiente: null, proporciones: new Map(), observadas: new Set(), oculta: false, sinParada: false, observadores: [] };
        estados.set(raiz, e);
        e.indice = Math.max(0, Math.trunc(Number(raiz.getAttribute(`${P}carousel-index`)) || 0));
        // Sin `prefers-reduced-motion: reduce`, gira sola; con la preferencia, empieza detenida y se inicia con el botón.
        e.girando = autoplay(raiz) > 0 && !prefersReducedMotion();
        escuchar(raiz, e);
    }
    // Nueva, o de vuelta en el documento después de salir: vuelve a observar y toma el índice que trae el HTML.
    const llega = !vivas.has(raiz);
    if (llega) {
        if (!nuevo) e.indice = Math.max(0, Math.trunc(Number(raiz.getAttribute(`${P}carousel-index`)) || 0));
        vivas.add(raiz);
        conectar(raiz, e);
    }
    const slides = diapositivas(raiz);
    if (slides.length === 0) {
        if (!raiz.hidden) {
            raiz.hidden = true;
            e.oculta = true;
        }
        programar(raiz);
        return;
    }
    if (e.oculta) {
        raiz.hidden = false;
        e.oculta = false;
    }
    vincular(raiz, slides);
    observar(raiz, e, slides);
    medir(raiz, e);
    pintar(raiz);
    if (llega && e.indice > 0) {
        e.pendiente = e.indice;
        armarSeguro(raiz, e);
        desplazar(raiz, e.indice, 'auto');
    }
    programar(raiz);
}

function alHacerClick(destino: Element): boolean {
    const boton = destino.closest<HTMLElement>(`[${P}carousel-play], [${P}carousel-prev], [${P}carousel-next], [${P}carousel-dot], [${P}carousel-thumb]`);
    if (!boton) return false;
    const raiz = contenedor(boton, 'carousel');
    const e = raiz && estados.get(raiz);
    if (!raiz || !e) return false;
    if (boton.hasAttribute(`${P}carousel-play`)) {
        rotar(raiz, !e.girando);
        return true;
    }
    if (boton.getAttribute('aria-disabled') === 'true') return true;
    const total = diapositivas(raiz).length;
    if (boton.hasAttribute(`${P}carousel-dot`)) {
        irA(raiz, inicioDePagina(puntos(raiz).indexOf(boton), total, e.vista), true);
        return true;
    }
    if (boton.hasAttribute(`${P}carousel-thumb`)) {
        irA(raiz, acotar(miniaturas(raiz).indexOf(boton), total, e.vista), true);
        return true;
    }
    const destinoIndice = destinoPaso(desde(raiz, e), boton.hasAttribute(`${P}carousel-next`) ? 1 : -1, total, e.vista, bucle(raiz));
    if (destinoIndice !== null) irA(raiz, destinoIndice, true);
    return true;
}

/** Las flechas recorren las miniaturas que se pueden elegir (con varias por vista, hasta la última que empieza una vista). */
function alTeclearMiniatura(miniatura: HTMLElement, tecla: string): boolean {
    const raiz = contenedor(miniatura, 'carousel');
    const e = raiz && estados.get(raiz);
    if (!raiz || !e) return false;
    const total = diapositivas(raiz).length;
    const lista = miniaturas(raiz);
    const elegibles = lista.slice(0, ultimoInicio(total, e.vista) + 1);
    const desdeMiniatura = elegibles[acotar(lista.indexOf(miniatura), total, e.vista)];
    if (!desdeMiniatura) return false;
    const d = destinoDe(elegibles, desdeMiniatura, tecla, { orientation: 'horizontal', rtl: esRtl(miniatura), wrap: bucle(raiz) });
    if (!d) return false;
    if (irA(raiz, elegibles.indexOf(d), true)) d.focus();
    return true;
}

function alPresionarTecla(destino: Element, tecla: string): boolean {
    const miniatura = destino.closest<HTMLElement>(`[${P}carousel-thumb]`);
    if (miniatura) return alTeclearMiniatura(miniatura, tecla);
    const punto = destino.closest<HTMLElement>(`[${P}carousel-dot]`);
    if (!punto) return false;
    const raiz = contenedor(punto, 'carousel');
    const e = raiz && estados.get(raiz);
    if (!raiz || !e) return false;
    const lista = puntos(raiz);
    const d = destinoDe(lista, punto, tecla, { orientation: 'horizontal', rtl: esRtl(punto), wrap: bucle(raiz) });
    if (!d) return false;
    // El foco va al punto sólo si el cambio quedó: frenado, sigue en el elegido (no en uno «no seleccionado»).
    if (irA(raiz, inicioDePagina(lista.indexOf(d), diapositivas(raiz).length, e.vista), true)) d.focus();
    return true;
}

export const ficha = {
    preparar,
};
