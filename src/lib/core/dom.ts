// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { emitir, type TsChangeDetail } from './eventos';
import { nextIndex, type RovingOpciones } from './roving';

export const P = 'data-ts-';

export const claseDS = (nombre: string): string => `ts ${nombre}`;

export function contenedor(el: Element, nombre: string): HTMLElement | null {
    return el.closest<HTMLElement>(`[${P}${nombre}]`);
}

export function partes(raiz: HTMLElement, nombre: string, parte: string): HTMLElement[] {
    return [...raiz.querySelectorAll<HTMLElement>(`[${P}${nombre}-${parte}]`)].filter(
        (el) => el.closest(`[${P}${nombre}]`) === raiz,
    );
}

export function mostrar(el: HTMLElement, visible: boolean): void {
    el.hidden = !visible;
}

export function avisar(el: HTMLElement, detalle: TsChangeDetail): boolean {
    return emitir(el, 'ts:change', detalle, true);
}

const conCursorAlFinal = ((globalThis as unknown as Record<symbol, WeakSet<Element> | undefined>)[Symbol.for('taisho.core.cursor')] ??= new WeakSet<Element>());

export function cursorAlFinal(root: Document | HTMLElement): void {
    for (const campo of root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')) {
        if (conCursorAlFinal.has(campo) || campo === document.activeElement) continue;
        conCursorAlFinal.add(campo);
        const largo = campo.value.length;
        if (largo === 0 || campo.selectionStart !== 0 || campo.selectionEnd !== 0) continue;
        campo.setSelectionRange(largo, largo);
    }
}

export function alEnfocarRequerido(destino: Element): void {
    if (destino.hasAttribute(`${P}required-proxy`)) (destino.previousElementSibling as HTMLElement | null)?.focus();
}

/** True si el elemento se escribe de derecha a izquierda. */
export function esRtl(el: Element): boolean {
    return getComputedStyle(el).direction === 'rtl';
}

/**
 * Elemento al que hay que ir con la tecla dentro de `items` (los navegables, en orden de DOM) desde `actual`,
 * o `null` si la tecla no navega o `actual` no está en la lista. Sólo calcula: no enfoca ni activa nada, así que
 * sirve también donde el foco lógico no es el del DOM (`aria-activedescendant`).
 */
export function destinoDe<T extends HTMLElement>(items: T[], actual: T, tecla: string, opciones: RovingOpciones = {}): T | null {
    const idx = items.indexOf(actual);
    const destino = idx < 0 ? null : nextIndex(tecla, idx, items.length, opciones);
    return destino === null ? null : items[destino];
}

export interface MoverFocoOpciones<T extends HTMLElement> extends RovingOpciones {
    /** Qué hacer al llegar al destino, ya enfocado. Sin él sólo se mueve el foco (p. ej. modo múltiple con `aria-pressed`). */
    alLlegar?: (destino: T) => void;
}

/**
 * `destinoDe` + enfocar + `alLlegar`. Devuelve `true` si la tecla navegó y quien llama debe consumir el
 * evento; `false` si no. Activar el destino es decisión de `alLlegar`: segmented y tabs seleccionan; un grupo
 * de selección múltiple, los puntos de un carrusel o un stepper deciden lo suyo.
 */
export function moverFoco<T extends HTMLElement>(
    items: T[],
    actual: T,
    tecla: string,
    { alLlegar, ...teclado }: MoverFocoOpciones<T> = {},
): boolean {
    const destino = destinoDe(items, actual, tecla, teclado);
    if (!destino) return false;
    destino.focus();
    alLlegar?.(destino);
    return true;
}
