// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { arribas, offsetTotal } from './logica/sticky';
import { setVars } from './vars';

/** Lo que se pega arriba: la barra, el banner, el encabezado de una tabla y el Stepper con `is-sticky`. */
export const PEGAJOSOS = ':is(.nav-bar-root, .banner, .stepper).is-sticky, .table-wrapper.is-sticky thead';
const CANDIDATOS = '.nav-bar-root, .banner, .table-wrapper, .stepper';

const vigilados = new Set<HTMLElement>();
let observador: ResizeObserver | undefined;

/** ¿Se pega a la página? No, si algún ancestro tiene scroll propio (`overflow` auto, scroll o hidden): ahí se pega. */
function enLaPagina(el: HTMLElement): boolean {
    for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
        if (/^(auto|scroll|hidden)$/.test(getComputedStyle(p).overflowY)) return false;
    }
    return true;
}

function publicar(): void {
    for (const el of vigilados) {
        if (el.isConnected && el.matches(PEGAJOSOS)) continue;
        vigilados.delete(el);
        observador?.unobserve(el);
    }
    // En orden de documento: un Stepper pegajoso bajo una NavBar pegajosa se pega debajo de ella (`top: var(--ts-sticky-top)`).
    // Sólo lo que se pega a la página: uno dentro de un contenedor con scroll propio se pega ahí y no tapa el foco de la página.
    const fuera = [...vigilados].filter((el) => !enLaPagina(el));
    fuera.forEach((el) => setVars(el, { '--ts-sticky-top': null }));
    const orden = [...vigilados].filter(enLaPagina).sort((a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1));
    const altos = orden.map((el) => el.getBoundingClientRect().height);
    const tops = arribas(altos);
    orden.forEach((el, i) => setVars(el, { '--ts-sticky-top': `${tops[i]}px` }));
    setVars(document.documentElement, { '--ts-sticky-offset': offsetTotal(altos) });
}

export function sincronizar(root: Document | HTMLElement): void {
    if (typeof ResizeObserver !== 'undefined') {
        observador ??= new ResizeObserver(publicar);
        for (const el of root.querySelectorAll<HTMLElement>(PEGAJOSOS)) {
            if (vigilados.has(el)) continue;
            vigilados.add(el);
            observador.observe(el);
        }
    }
    publicar();
}

/** Un `is-sticky` que se pone o se quita en caliente no cambia el alto del elemento: hay que mirar la clase. */
export function alCambiarClase(root: Document | HTMLElement, destinos: Element[]): void {
    if (destinos.some((d) => d.matches(CANDIDATOS))) sincronizar(root);
}

export const ficha = {
    PEGAJOSOS,
    sincronizar,
    alCambiarClase,
};
