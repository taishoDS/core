// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { P, avisar, contenedor, esRtl, moverFoco, partes } from './dom';

const inicial = new WeakMap<HTMLElement, string[]>();
/** Las opciones que deshabilitó el grupo (`is-disabled` en la raíz): al sacarla vuelven sólo ésas, no las que ya venían deshabilitadas. */
const porElGrupo = new WeakSet<HTMLElement>();

const items = (raiz: HTMLElement): HTMLElement[] => partes(raiz, 'toggle-group', 'item');
const valorDe = (item: HTMLElement): string | null => item.getAttribute(`${P}value`);
const presionado = (item: HTMLElement): boolean => item.getAttribute('aria-pressed') === 'true';
const inactivo = (raiz: HTMLElement, item: HTMLElement): boolean => item.hasAttribute('disabled') || raiz.classList.contains('is-disabled');

function habilitados(raiz: HTMLElement): HTMLElement[] {
    return items(raiz).filter((i) => !inactivo(raiz, i));
}

function seleccion(raiz: HTMLElement): string[] {
    return items(raiz).filter(presionado).map(valorDe).filter((v): v is string => v !== null);
}

/** La selección después de alternar `valor`: en modo único suelta a las demás y deja soltar la propia; en múltiple, independiente. */
function alternar(raiz: HTMLElement, valor: string): string[] {
    const actual = seleccion(raiz);
    const estaba = actual.includes(valor);
    if (!raiz.hasAttribute(`${P}multiple`)) return estaba ? [] : [valor];
    const nueva = estaba ? actual.filter((v) => v !== valor) : [...actual, valor];
    return items(raiz).map(valorDe).filter((v): v is string => v !== null && nueva.includes(v));
}

/** Una sola parada de Tab: el ítem con el foco si está adentro; si no, el primero presionado o el primero habilitado. */
function fijarParada(raiz: HTMLElement): void {
    const navegables = habilitados(raiz);
    const conFoco = navegables.find((i) => i === document.activeElement);
    const parada = conFoco ?? navegables.find(presionado) ?? navegables[0];
    for (const i of items(raiz)) i.tabIndex = i === parada ? 0 : -1;
}

/** Un `<input type="hidden" name>` por valor presionado, con el nombre de `data-ts-name`. Sólo reescribe si cambió. */
function sincronizarEnvio(raiz: HTMLElement): void {
    const nombre = raiz.getAttribute(`${P}name`);
    if (!nombre) return;
    const deshabilitado = raiz.classList.contains('is-disabled');
    const campos = [...raiz.querySelectorAll<HTMLInputElement>(`[${P}toggle-group-value]`)].filter((c) => contenedor(c, 'toggle-group') === raiz);
    const valores = seleccion(raiz);
    const iguales =
        campos.length === valores.length && campos.every((c, k) => c.value === valores[k] && c.name === nombre && c.disabled === deshabilitado);
    if (iguales) return;
    for (const c of campos) c.remove();
    for (const v of valores) {
        const campo = document.createElement('input');
        campo.type = 'hidden';
        campo.name = nombre;
        campo.value = v;
        campo.disabled = deshabilitado;
        campo.setAttribute(`${P}toggle-group-value`, '');
        raiz.append(campo);
    }
}

/**
 * Si el grupo pasa a otra línea, marca la primera y la última opción de cada línea (`is-row-start` / `is-row-end`) para que el CSS
 * les redondee las puntas. En vertical no hay líneas.
 */
function marcarLineas(raiz: HTMLElement): void {
    const bs = items(raiz);
    const vertical = raiz.classList.contains('orientation-vertical');
    const arriba = bs.map((b) => b.offsetTop);
    bs.forEach((b, k) => {
        b.classList.toggle('is-row-start', !vertical && k > 0 && arriba[k] !== arriba[k - 1]);
        b.classList.toggle('is-row-end', !vertical && k < bs.length - 1 && arriba[k] !== arriba[k + 1]);
    });
}

/** `is-disabled` en la raíz deshabilita el grupo entero: `disabled` en cada opción y `aria-disabled` en la raíz. */
function copiarDeshabilitado(raiz: HTMLElement): void {
    const apagado = raiz.classList.contains('is-disabled');
    if (apagado) raiz.setAttribute('aria-disabled', 'true');
    else if (raiz.getAttribute('aria-disabled') === 'true') raiz.removeAttribute('aria-disabled');
    for (const i of items(raiz)) {
        if (apagado && !i.hasAttribute('disabled')) {
            i.setAttribute('disabled', '');
            porElGrupo.add(i);
        } else if (!apagado && porElGrupo.has(i)) {
            i.removeAttribute('disabled');
            porElGrupo.delete(i);
        }
    }
}

/** Lleva el estado deshabilitado, `is-selected`, la parada de Tab y los campos del formulario al de la raíz y `aria-pressed`. */
function sincronizar(raiz: HTMLElement): void {
    // Lo que el HTML escrito a mano puede olvidar: el rol del grupo y el estado de cada opción (sin `aria-pressed` el botón no se anuncia como alternable).
    if (!raiz.hasAttribute('role')) raiz.setAttribute('role', 'group');
    for (const i of items(raiz)) if (!i.hasAttribute('aria-pressed')) i.setAttribute('aria-pressed', 'false');
    copiarDeshabilitado(raiz);
    for (const i of items(raiz)) i.classList.toggle('is-selected', presionado(i));
    fijarParada(raiz);
    sincronizarEnvio(raiz);
}

function pintar(raiz: HTMLElement, valores: readonly string[]): void {
    for (const i of items(raiz)) i.setAttribute('aria-pressed', String(valores.includes(valorDe(i) ?? '')));
    sincronizar(raiz);
}

/** Al salir del grupo, la parada vuelve a la primera presionada (o a la primera habilitada). */
function alSalir(raiz: HTMLElement, e: FocusEvent): void {
    if (e.relatedTarget instanceof Node && raiz.contains(e.relatedTarget)) return;
    const navegables = habilitados(raiz);
    const parada = navegables.find(presionado) ?? navegables[0];
    for (const i of items(raiz)) i.tabIndex = i === parada ? 0 : -1;
}

/**
 * Sigue los cambios hechos desde código (`aria-pressed` y `disabled` de una opción, `is-disabled` de la raíz) sin emitir
 * `ts:change`. En modo único, la opción que se presionó por código suelta a las demás.
 */
function alCambiar(raiz: HTMLElement, cambios: readonly MutationRecord[]): void {
    for (const c of cambios) {
        const t = c.target as HTMLElement;
        if (c.attributeName === 'aria-pressed' && presionado(t) && !raiz.hasAttribute(`${P}multiple`)) {
            for (const otro of items(raiz)) if (otro !== t && presionado(otro)) otro.setAttribute('aria-pressed', 'false');
        }
    }
    if (cambios.some((c) => c.attributeName !== 'class' || c.target === raiz)) sincronizar(raiz);
}

/**
 * Anota la selección inicial (la de `form.reset()`) y deja escuchando a la raíz: el foco (la parada de Tab), el reset de su
 * formulario y los cambios desde código. Sólo la primera vez; las siguientes sólo sincroniza.
 */
export function preparar(raiz: HTMLElement): void {
    if (!inicial.has(raiz)) {
        inicial.set(raiz, seleccion(raiz));
        raiz.addEventListener('focusin', () => fijarParada(raiz));
        raiz.addEventListener('focusout', (e) => alSalir(raiz, e));
        raiz.closest('form')?.addEventListener('reset', (e) =>
            setTimeout(() => {
                if (!e.defaultPrevented) pintar(raiz, inicial.get(raiz)!);
            }, 0),
        );
        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => marcarLineas(raiz)).observe(raiz);
        if (typeof MutationObserver !== 'undefined') {
            new MutationObserver((cambios) => alCambiar(raiz, cambios)).observe(raiz, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'disabled', 'class'] });
        }
    }
    sincronizar(raiz);
}

export function alHacerClick(destino: Element): boolean {
    const item = destino.closest<HTMLElement>(`[${P}toggle-group-item]`);
    const raiz = item && contenedor(item, 'toggle-group');
    const valor = item && valorDe(item);
    if (!item || !raiz || valor === null || inactivo(raiz, item)) return false;
    const nueva = alternar(raiz, valor);
    if (avisar(raiz, { component: 'toggle-group', value: valor, selection: nueva })) pintar(raiz, nueva);
    return true;
}

/** Flechas, Inicio y Fin: sólo mueven el foco (no cambian `aria-pressed`). Espacio y Enter los resuelve el `<button>` con su clic. */
export function alPresionarTecla(destino: Element, tecla: string): boolean {
    const item = destino.closest<HTMLElement>(`[${P}toggle-group-item]`);
    const raiz = item && contenedor(item, 'toggle-group');
    if (!item || !raiz) return false;
    const orientation = raiz.classList.contains('orientation-vertical') ? 'vertical' : 'horizontal';
    return moverFoco(habilitados(raiz), item, tecla, { orientation, rtl: esRtl(raiz) });
}

export const ficha = {
    alHacerClick,
    alPresionarTecla,
    preparar,
};
