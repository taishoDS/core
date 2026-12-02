// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { P, avisar, contenedor, partes } from './dom';
import { textoDe } from './textos';

const TEXTOS = {
    es: {
        stepSummary: (n: number, total: number, rotulo: string) => `Paso ${n} de ${total} · ${rotulo}`,
        stepComplete: 'Completado',
        stepError: 'Con error',
        stepLoading: 'Validando',
        stepDisabled: 'No disponible',
        stepGoTo: (rotulo: string) => `Ir a: ${rotulo}`,
    },
    en: {
        stepSummary: (n: number, total: number, rotulo: string) => `Step ${n} of ${total} · ${rotulo}`,
        stepComplete: 'Completed',
        stepError: 'Error',
        stepLoading: 'Validating',
        stepDisabled: 'Unavailable',
        stepGoTo: (rotulo: string) => `Go to: ${rotulo}`,
    },
};

const RAIZ = `[${P}stepper]`;
const pasos = (raiz: HTMLElement): HTMLElement[] => partes(raiz, 'stepper', 'step');
const propio = <T extends Element>(raiz: HTMLElement, selector: string): T | undefined =>
    [...raiz.querySelectorAll<T>(selector)].find((el) => el.closest(RAIZ) === raiz);
/** El rótulo sin el «Opcional» que puede llevar debajo: sólo el texto propio de `stepper-label`. */
const rotuloDe = (paso: HTMLElement): string =>
    [...(paso.querySelector('.stepper-label')?.childNodes ?? [])].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();

const poner = (el: Element, nombre: string, valor: string | null): void => {
    if (valor === null) {
        if (el.hasAttribute(nombre)) el.removeAttribute(nombre);
    } else if (el.getAttribute(nombre) !== valor) el.setAttribute(nombre, valor);
};

/**
 * `aria-current="step"` sigue a `is-active` (uno solo, el primero): en el disparador si lo hay y si no en el paso. El disparador
 * del actual no se activa (`aria-disabled`).
 */
function alinear(raiz: HTMLElement): number {
    const lista = pasos(raiz);
    const actual = lista.findIndex((p) => p.classList.contains('is-active'));
    if (actual < 0) return actual;
    lista.forEach((paso, i) => {
        const disparador = paso.querySelector<HTMLElement>('.stepper-trigger');
        poner(paso, 'aria-current', i === actual && !disparador ? 'step' : null);
        if (!disparador) return;
        poner(disparador, 'aria-current', i === actual ? 'step' : null);
        poner(disparador, 'aria-disabled', i === actual ? 'true' : null);
    });
    return actual;
}

let ids = 0;

/** El estado de un paso que la app cambió por clase: el texto oculto, `aria-busy` y `aria-describedby` del mensaje de error. */
function sincronizar(raiz: HTMLElement, paso: HTMLElement): void {
    const clase = (c: string) => paso.classList.contains(c);
    const estado = estadoDe(paso);
    const partes = [estado ? textoDe(raiz, TEXTOS, estado) : '', clase('is-disabled') ? textoDe(raiz, TEXTOS, 'stepDisabled') : ''].filter(Boolean);
    const texto = partes.map((x, i) => (i ? x.charAt(0).toLocaleLowerCase() + x.slice(1) : x)).join(', ');
    const oculto = paso.querySelector('[data-stepper-state]');
    if (oculto && oculto.textContent !== texto) oculto.textContent = texto;
    poner(paso, 'aria-busy', clase('is-loading') ? 'true' : null);
    const descripcion = paso.querySelector<HTMLElement>(':scope > .stepper-description');
    const disparador = paso.querySelector('.stepper-trigger');
    if (descripcion && clase('is-invalid') && !descripcion.id) descripcion.id = `ts-stepper-desc-${++ids}`;
    const vinculo = descripcion && clase('is-invalid') ? descripcion.id : null;
    poner(disparador ?? paso, 'aria-describedby', vinculo);
    if (disparador) poner(paso, 'aria-describedby', null);
}

/** El resumen («Paso 2 de 4 · Plan») y la barra por pasos del modo mínimo. */
export function resumir(raiz: HTMLElement): void {
    const lista = pasos(raiz);
    const actual = alinear(raiz);
    if (actual < 0) return;
    const texto = textoDe(raiz, TEXTOS, 'stepSummary')(actual + 1, lista.length, rotuloDe(lista[actual]));
    const destino = propio<HTMLElement>(raiz, '[data-stepper-summary-text]');
    if (destino && destino.textContent !== texto) destino.textContent = texto;
    const barra = propio<HTMLElement>(raiz, '[data-stepper-summary] .progress');
    if (!barra) return;
    barra.querySelectorAll('[data-progress-step]').forEach((s, i) => s.classList.toggle('is-filled', i <= actual));
    barra.setAttribute('aria-valuenow', String(actual + 1));
    barra.setAttribute('aria-valuetext', (barra.getAttribute('aria-valuetext') ?? '').replace(/\d+/, String(actual + 1)));
}

/**
 * ¿Entra? Todos los pasos en la misma línea y sin desbordar. Se prueba expandido, después comprimido y si no, queda el mínimo
 * (resumen y barra por pasos). Todo en el mismo turno, sin pintar en el medio. Vertical no se comprime.
 */
export function medir(raiz: HTMLElement): void {
    if (!raiz.isConnected || raiz.clientWidth === 0) return;
    raiz.classList.add('is-measured');
    raiz.classList.remove('is-compressed', 'is-minimal');
    if (raiz.classList.contains('orientation-vertical')) return;
    const entra = () => {
        const arribas = pasos(raiz).map((p) => Math.round(p.getBoundingClientRect().top));
        return arribas.every((a) => Math.abs(a - arribas[0]) <= 1) && raiz.scrollWidth <= raiz.clientWidth;
    };
    if (entra()) return;
    raiz.classList.add('is-compressed');
    if (!entra()) raiz.classList.add('is-minimal');
}

/** Un disparador (`<button data-ts-stepper-trigger>`) de un paso que no es el actual: avisa con `ts:change` y, si nadie lo frena, lo activa. No mueve el foco. */
export function alHacerClick(destino: Element, evento?: Event): boolean {
    // El enlace del paso actual no navega (queda para que el foco no se pierda).
    const enlace = destino.closest<HTMLElement>('a.stepper-trigger[aria-disabled="true"]');
    if (enlace && enlace.closest(RAIZ)) {
        evento?.preventDefault();
        return true;
    }
    const disparador = destino.closest<HTMLElement>(`[${P}stepper-trigger]`);
    if (!disparador) return false;
    const raiz = contenedor(disparador, 'stepper');
    const paso = disparador.closest<HTMLElement>(`[${P}stepper-step]`);
    if (!raiz || !paso || paso.closest(RAIZ) !== raiz) return false;
    if (paso.classList.contains('is-active') || paso.classList.contains('is-disabled') || disparador.matches(':disabled, [aria-disabled="true"]')) return true;
    const lista = pasos(raiz);
    const index = lista.indexOf(paso);
    const value = paso.getAttribute(`${P}value`) ?? String(index);
    if (!avisar(raiz, { component: 'stepper', value, index })) return true;
    for (const p of lista) p.classList.toggle('is-active', p === paso);
    resumir(raiz);
    return true;
}

/** El estado de un paso que se anuncia: validando, con error o hecho. */
const estadoDe = (paso: HTMLElement): 'stepLoading' | 'stepError' | 'stepComplete' | '' =>
    paso.classList.contains('is-loading') ? 'stepLoading' : paso.classList.contains('is-invalid') ? 'stepError' : paso.classList.contains('is-complete') ? 'stepComplete' : '';
const anteriores = new WeakMap<HTMLElement, string>();

/** Lo que cambió de estado se dice en la región viva de la raíz: «Plan: con error. No pudimos procesar el pago.». */
function anunciar(raiz: HTMLElement, paso: HTMLElement): void {
    const estado = estadoDe(paso);
    const antes = anteriores.get(paso);
    anteriores.set(paso, estado);
    if (antes === undefined || antes === estado || !estado) return;
    const region = propio<HTMLElement>(raiz, '[data-stepper-live]');
    if (!region) return;
    const nombre = textoDe(raiz, TEXTOS, estado);
    const detalle = estado === 'stepError' ? paso.querySelector('.stepper-description')?.textContent?.trim() : '';
    region.textContent = `${rotuloDe(paso)}: ${nombre.charAt(0).toLocaleLowerCase()}${nombre.slice(1)}.${detalle ? ` ${detalle}` : ''}`;
}

/** La app cambió clases por código: `aria-current` y el disparador siguen a `is-active`, el resumen se reescribe y el estado se anuncia (sin `ts:change`). */
export function alCambiarClase(destinos: Element[]): void {
    const raices = new Set<HTMLElement>();
    for (const d of destinos) {
        if (!d.matches?.(`[${P}stepper-step]`)) continue;
        const raiz = contenedor(d, 'stepper');
        if (!raiz) continue;
        raices.add(raiz);
        anunciar(raiz, d as HTMLElement);
        sincronizar(raiz, d as HTMLElement);
    }
    for (const r of raices) resumir(r);
}

const vigilados = new WeakSet<Node>();
const medidas = new WeakSet<Element>();
let observador: ResizeObserver | undefined;

/** Escribe el resumen de cada Stepper, mide si entra y, la primera vez, vigila sus cambios de ancho y de clase. */
export function refrescar(root: Document | HTMLElement): void {
    for (const r of root.querySelectorAll<HTMLElement>(RAIZ)) {
        resumir(r);
        for (const p of pasos(r)) if (!anteriores.has(p)) anteriores.set(p, estadoDe(p));
        medir(r);
        if (typeof ResizeObserver === 'undefined' || medidas.has(r)) continue;
        medidas.add(r);
        (observador ??= new ResizeObserver((cambios) => cambios.forEach((c) => medir(c.target as HTMLElement)))).observe(r);
    }
    const doc = root.ownerDocument ?? root;
    if (typeof MutationObserver === 'undefined' || vigilados.has(doc)) return;
    vigilados.add(doc);
    // Con la fila comprimida los rótulos no se ven: mientras un disparador tiene el foco, el resumen dice «Ir a: Plan».
    doc.addEventListener('focusin', (e) => {
        const disparador = (e.target as Element | null)?.closest?.('.stepper-trigger');
        const raiz = disparador?.closest<HTMLElement>(RAIZ);
        const paso = disparador?.closest<HTMLElement>(`[${P}stepper-step]`);
        const texto = raiz && propio<HTMLElement>(raiz, '[data-stepper-summary-text]');
        if (!paso || !texto || paso.classList.contains('is-active')) return;
        texto.textContent = textoDe(raiz, TEXTOS, 'stepGoTo')(rotuloDe(paso));
    });
    doc.addEventListener('focusout', (e) => {
        const raiz = (e.target as Element | null)?.closest?.<HTMLElement>(RAIZ);
        if (raiz) resumir(raiz);
    });
    new MutationObserver((cambios) => {
        alCambiarClase(cambios.filter((c) => c.type === 'attributes').map((c) => c.target as Element));
        // Pasos que se agregan o se quitan: se vuelve a resumir y a medir (el ancho de la raíz no cambió, así que no avisa el ResizeObserver).
        const raices = new Set<HTMLElement>();
        for (const c of cambios) if (c.type === 'childList' && (c.target as Element).matches?.(RAIZ)) raices.add(c.target as HTMLElement);
        for (const r of raices) {
            resumir(r);
            medir(r);
        }
    }).observe(doc, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}

export const ficha = {
    alHacerClick,
    refrescar,
};
