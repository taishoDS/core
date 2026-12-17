// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { commandKeyAction, filterItems, isTriggerShortcut } from './logica/command-palette';
import { P, avisar } from './dom';
import * as lb from './listbox';

const dialogoDe = (raiz: HTMLElement) => raiz.querySelector<HTMLDialogElement>(`[${P}command-dialog]`);

const cargandoAhora = (raiz: HTMLElement) => lb.panelDe(raiz)?.getAttribute('aria-busy') === 'true';

function filtrar(raiz: HTMLElement, query: string): void {
    const panel = lb.panelDe(raiz);
    if (!panel) return;
    const todas = [...panel.querySelectorAll<HTMLElement>('[role="option"]')];
    // Con `data-ts-async` la búsqueda es de la app: las opciones llegan ya filtradas y no se oculta ninguna.
    const asincrono = raiz.hasAttribute(`${P}async`);

    const visibles = new Set(
        asincrono ? todas.map((o) => o.getAttribute(`${P}value`) ?? '') : filterItems(
            todas.map((o) => ({
                id: o.getAttribute(`${P}value`) ?? '',
                // La etiqueta es la de `[data-cmd-label]`: el dato del final (`data-cmd-meta`) no entra en el filtro.
                label: (o.querySelector(`[data-cmd-label]`)?.textContent ?? o.textContent ?? '').trim(),
                keywords: (o.getAttribute(`${P}keywords`) ?? '').split(/\s+/).filter(Boolean),
                action: () => {},
            })),
            query,
        ).map((i) => i.id),
    );
    for (const o of todas) o.hidden = !visibles.has(o.getAttribute(`${P}value`) ?? '');

    for (const g of panel.querySelectorAll<HTMLElement>(`[${P}command-group]`)) {
        g.hidden = !g.querySelector('[role="option"]:not([hidden])');
    }
    // Mientras carga, «Buscando…» ocupa el lugar del vacío, y sólo si no hay opciones.
    const hay = todas.some((o) => !o.hidden);
    const cargando = cargandoAhora(raiz);
    const carga = raiz.querySelector<HTMLElement>(`[${P}listbox-loading]`);
    if (carga) carga.hidden = !(cargando && !hay);
    const vacio = raiz.querySelector<HTMLElement>(`[${P}listbox-empty]`);
    if (vacio) {
        vacio.hidden = hay || cargando;
        vacio.dataset.tsEmptyDefault ??= vacio.textContent ?? '';
        const plantilla = vacio.getAttribute(`${P}empty-for`);
        vacio.textContent = query && plantilla ? plantilla.replace('{q}', () => query) : vacio.dataset.tsEmptyDefault;
    }
    lb.activar(raiz, lb.opciones(panel)[0] ?? null);
}

/**
 * Marca la paleta como buscando o no: `aria-busy` en la lista y los puntos de carga en el campo. Las opciones que ya había
 * siguen visibles; «Buscando…» aparece sólo si no hay ninguna. Con `false` vuelve a calcular el vacío y activa la primera opción.
 * La app lo llama al oír un `ts:change` con `query` y otra vez al terminar de reemplazar las opciones.
 */
export function cargando(root: HTMLElement, loading: boolean): void {
    const panel = lb.panelDe(root);
    if (!panel) return;
    if (loading) panel.setAttribute('aria-busy', 'true');
    else panel.removeAttribute('aria-busy');
    const puntos = root.querySelector<HTMLElement>(`[${P}listbox-spinner]`);
    if (puntos) puntos.hidden = !loading;
    filtrar(root, root.querySelector<HTMLInputElement>(`[${P}listbox-input]`)?.value ?? '');
}

export function abrir(raiz: HTMLElement, abierto: boolean): void {
    const dlg = dialogoDe(raiz);
    if (!dlg) return;
    if (abierto) {
        dlg.showModal();
        const input = raiz.querySelector<HTMLInputElement>(`[${P}listbox-input]`);
        if (input) {
            input.value = '';
            input.focus();
        }
        filtrar(raiz, '');
    } else {
        dlg.close();
    }
}

export function alPresionarTeclaGlobal(e: { key: string; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }): boolean {
    if (!(e.metaKey || e.ctrlKey)) return false;
    for (const raiz of document.querySelectorAll<HTMLElement>(`[${P}command-palette]`)) {
        // `data-ts-shortcut=""` apaga el atajo.
        if (!isTriggerShortcut(e, raiz.getAttribute(`${P}shortcut`) ?? 'k')) continue;
        const dlg = dialogoDe(raiz);
        abrir(raiz, !dlg?.open);
        return true;
    }
    return false;
}

export function alHacerClick(destino: Element): boolean {
    const abridor = destino.closest<HTMLElement>(`[${P}command-open]`);
    if (abridor) {
        const id = abridor.getAttribute(`${P}command-open`);
        const raiz = id
            ? document.getElementById(id)
            : document.querySelector<HTMLElement>(`[${P}command-palette]`);
        if (raiz) {
            abrir(raiz, true);
            return true;
        }
    }

    const raiz = destino.closest<HTMLElement>(`[${P}command-palette]`);
    if (!raiz) return false;
    const opcion = destino.closest<HTMLElement>('[role="option"]');
    if (!opcion) return false;

    const valor = opcion.getAttribute(`${P}value`) ?? '';
    if (avisar(raiz, { component: 'command-palette', value: valor })) abrir(raiz, false);
    return true;
}

export function alPresionarTecla(destino: Element, tecla: string): boolean {
    const raiz = destino.closest<HTMLElement>(`[${P}command-palette]`);
    if (!raiz) return false;

    const accion = commandKeyAction(tecla);
    if (accion === 'choose') {
        const panel = lb.panelDe(raiz);
        const op = panel ? lb.activa(raiz, panel) : null;
        if (!op) return false;
        const valor = op.getAttribute(`${P}value`) ?? '';
        if (avisar(raiz, { component: 'command-palette', value: valor })) abrir(raiz, false);
        return true;
    }
    return accion === 'next' || accion === 'prev' ? lb.navegar(raiz, tecla) : false;
}

/**
 * Al cerrarse el `<dialog>` (Escape, clic afuera, elegir o `abrir(false)`) con texto escrito, la búsqueda se vacía y se
 * avisa una sola vez con `query: ''`. Sin texto no avisa; abrir tampoco.
 */
export function alCerrar(destino: Element): void {
    // `close` llega como tarea aparte: si la paleta ya se volvió a abrir, el aviso es del cierre anterior.
    if (!destino.matches?.(`[${P}command-dialog]`) || (destino as HTMLDialogElement).open) return;
    const raiz = destino.closest<HTMLElement>(`[${P}command-palette]`);
    const input = raiz?.querySelector<HTMLInputElement>(`[${P}listbox-input]`);
    if (!raiz || !input?.value) return;
    input.value = '';
    if (avisar(raiz, { component: 'command-palette', query: '' })) filtrar(raiz, '');
}

export function alEscribir(destino: Element): boolean {
    if (!(destino instanceof HTMLInputElement)) return false;
    const raiz = destino.closest<HTMLElement>(`[${P}command-palette]`);
    if (!raiz) return false;
    // Cada tecleo avisa la búsqueda; si la app lo frena, el filtrado queda a su cargo (como en el Combobox).
    if (avisar(raiz, { component: 'command-palette', query: destino.value })) filtrar(raiz, destino.value);
    return true;
}

export const ficha = {
    alCerrar,
    alEscribir,
    alHacerClick,
    alPresionarTecla,
    alPresionarTeclaGlobal,
};
