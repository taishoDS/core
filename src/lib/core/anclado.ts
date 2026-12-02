// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { computeFloatingPosition, type FloatingPlacement } from './floating';
import { setVars } from './vars';

declare const __TAISHO_CORE_VERSION__: string | undefined;

/**
 * Posición calculada por JavaScript para los paneles anclados (Menu con disparador, Popover, DatePicker, Combobox y
 * Tooltip). Con anclaje por CSS (`anchor-scope`) el navegador coloca y voltea el panel; sin él, la posición sale de
 * `floating.ts`. Coordenadas por `--ts-overlay-x/y/w/h`, nunca `style.left/top`.
 */

export interface OpcionesPosicion {
    preferido: FloatingPlacement;
    /** Margen mínimo al borde de la ventana. Predeterminado: el de `floating.ts` (8). */
    margen?: number;
    /** Combobox: la colocación es sólo el lado (`top`/`bottom`) y el panel toma el ancho del ancla. */
    lado?: boolean;
    /** Limita el alto del panel al que queda en el lado elegido (`--ts-overlay-h`). Predeterminado: sí. */
    alto?: boolean;
}

/**
 * Coloca `panel` junto a `ancla`: sin `is-anchored`, con `is-placed`, coordenadas y la clase `placement-*` del lado que
 * quedó después de voltear.
 */
export function posicionar(panel: HTMLElement, ancla: HTMLElement, { preferido, margen, lado = false, alto = true }: OpcionesPosicion): void {
    panel.classList.remove('is-anchored');
    panel.classList.add('is-placed');
    if (lado) setVars(panel, { '--ts-overlay-w': `${ancla.offsetWidth}px` });
    const { x, y, placement } = computeFloatingPosition(ancla, panel, preferido, undefined, margen, alto);
    setVars(panel, { '--ts-overlay-x': `${x}px`, '--ts-overlay-y': `${y}px` });
    for (const c of [...panel.classList]) if (c.startsWith('placement-')) panel.classList.remove(c);
    panel.classList.add(`placement-${lado ? placement.split('-')[0] : placement}`);
}

interface Anclado {
    ancla: HTMLElement;
    opciones: OpcionesPosicion;
}

/**
 * El estado vive en un registro global por versión (como `textos.ts` y `vars.ts`), no en variables del módulo: si la página llega a
 * evaluar dos copias de este archivo (el Modo directo, servido con otra URL), las dos ven los mismos paneles abiertos y el mismo vigía.
 */
interface Registro {
    abiertos: Map<HTMLElement, Anclado>;
    preferidos: WeakMap<HTMLElement, FloatingPlacement>;
    esperando: WeakMap<HTMLElement, ResizeObserver>;
    cuadro: number;
    vigia: MutationObserver | undefined;
    encendido: boolean;
    alMover: (() => void) | undefined;
}

const CLAVE = Symbol.for(`taisho.core.anclado@${typeof __TAISHO_CORE_VERSION__ === 'undefined' ? 'dev' : __TAISHO_CORE_VERSION__}`);
const global = globalThis as unknown as Record<symbol, Registro | undefined>;
const r = (global[CLAVE] ??= { abiertos: new Map(), preferidos: new WeakMap(), esperando: new WeakMap(), cuadro: 0, vigia: undefined, encendido: false, alMover: undefined });
const { abiertos, preferidos, esperando } = r;

export const soportaAnclaje = (): boolean =>
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('anchor-scope: all');

function dejarDeEsperar(panel: HTMLElement): void {
    esperando.get(panel)?.disconnect();
    esperando.delete(panel);
}

function estaAbierto(panel: HTMLElement): boolean {
    if (!panel.isConnected || panel.hidden) return false;
    return !('showPopover' in panel) || panel.matches(':popover-open');
}

/** Saca los paneles que ya no están abiertos o que salieron del documento, y apaga todo si no queda ninguno. */
function purgar(): void {
    for (const panel of abiertos.keys()) if (!estaAbierto(panel)) abiertos.delete(panel);
    if (!abiertos.size) apagar();
}

function alMover(): void {
    if (r.cuadro) return;
    r.cuadro = requestAnimationFrame(() => {
        r.cuadro = 0;
        purgar();
        for (const [panel, { ancla, opciones }] of abiertos) posicionar(panel, ancla, opciones);
    });
}

function encender(): void {
    if (r.encendido) return;
    r.encendido = true;
    const mover = (r.alMover ??= alMover);
    window.addEventListener('scroll', mover, true);
    window.addEventListener('resize', mover);
    // Un panel que sale del documento sin cerrarse (un cambio de ruta) no deja nada colgado.
    if (typeof MutationObserver !== 'undefined') {
        r.vigia = new MutationObserver(purgar);
        r.vigia.observe(document, { childList: true, subtree: true });
    }
}

function apagar(): void {
    if (!r.encendido) return;
    r.encendido = false;
    window.removeEventListener('scroll', r.alMover ?? alMover, true);
    window.removeEventListener('resize', r.alMover ?? alMover);
    r.vigia?.disconnect();
    r.vigia = undefined;
    cancelAnimationFrame(r.cuadro);
    r.cuadro = 0;
}

/** Coloca `panel` pegado a `ancla` y lo mantiene ahí (scroll en cualquier contenedor, resize) hasta que se cierre. */
export function anclar(panel: HTMLElement, ancla: HTMLElement, lado = false): void {
    dejarDeEsperar(panel);
    if (soportaAnclaje()) return;
    let preferido = preferidos.get(panel);
    if (!preferido) {
        const clase = [...panel.classList].find((c) => c.startsWith('placement-'))?.slice('placement-'.length);
        preferido = (lado ? `${clase ?? 'bottom'}-start` : (clase ?? 'bottom-start')) as FloatingPlacement;
        preferidos.set(panel, preferido);
    }
    const opciones = { preferido, lado };
    purgar();
    if (!abiertos.size) encender();
    abiertos.set(panel, { ancla, opciones });
    posicionar(panel, ancla, opciones);
}

/** Vuelve a colocar un panel anclado que cambió de alto (por ejemplo, un Combobox múltiple al sumar una etiqueta). */
export function reposicionar(panel: HTMLElement | null): void {
    const anclado = panel && abiertos.get(panel);
    if (anclado) posicionar(panel, anclado.ancla, anclado.opciones);
}

/**
 * Para el panel que abre el navegador solo (`popovertarget`): no hay una llamada de JavaScript pegada a `showPopover()`,
 * y el evento `toggle` llega en una tarea aparte, que puede perder contra el primer cuadro. Un `ResizeObserver` corre
 * después del layout y antes de pintar, así que el panel se coloca en el mismo cuadro en que aparece.
 */
export function anclarAlMostrar(panel: HTMLElement, ancla: HTMLElement): void {
    dejarDeEsperar(panel);
    if (soportaAnclaje() || typeof ResizeObserver === 'undefined') return;
    const observador = new ResizeObserver(() => {
        if (panel.getBoundingClientRect().width > 0) anclar(panel, ancla);
    });
    esperando.set(panel, observador);
    observador.observe(panel);
}

export function soltar(panel: HTMLElement): void {
    dejarDeEsperar(panel);
    abiertos.delete(panel);
    purgar();
}
