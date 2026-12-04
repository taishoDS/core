// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).

/** Ancho del área de un punto (2.5.8) y de un botón `size-sm`, en px: el umbral del contador sale de acá. */
export const PUNTO_PX = 24;
const MEDIO_PX = 12;

/** Cuántas diapositivas entran a la vez: el ancho del riel sobre el de una diapositiva (al menos una). */
export function porVista(anchoRiel: number, anchoDiapositiva: number): number {
    if (!(anchoRiel > 0) || !(anchoDiapositiva > 0)) return 1;
    return Math.max(1, Math.floor((anchoRiel + 1) / anchoDiapositiva));
}

/** El último índice en que puede empezar la vista (con varias por vista, la última página no se corre más). */
export function ultimoInicio(total: number, vista: number): number {
    return Math.max(0, total - Math.min(vista, total));
}

/** Cuántas páginas (puntos) hay: una por grupo de `vista` diapositivas, y la última llega justo al final. */
export function paginas(total: number, vista: number): number {
    if (total <= 0) return 0;
    const v = Math.min(vista, total);
    return Math.ceil((total - v) / v) + 1;
}

/** El índice de la primera diapositiva de una página. */
export function inicioDePagina(pagina: number, total: number, vista: number): number {
    return Math.min(Math.max(pagina, 0) * vista, ultimoInicio(total, vista));
}

/** La página que contiene un índice (desde el último inicio, la última). */
export function paginaDe(indice: number, total: number, vista: number): number {
    const n = paginas(total, vista);
    if (n === 0) return 0;
    if (indice >= ultimoInicio(total, vista)) return n - 1;
    return Math.min(Math.floor(Math.max(indice, 0) / vista), n - 1);
}

/** A dónde va «siguiente» (`paso` = 1) o «anterior» (`paso` = -1); `null` en el borde sin bucle. */
export function destinoPaso(indice: number, paso: 1 | -1, total: number, vista: number, bucle: boolean): number | null {
    const fin = ultimoInicio(total, vista);
    if (total < 2) return null;
    if (paso === 1) {
        if (indice >= fin) return bucle ? 0 : null;
        return Math.min(indice + vista, fin);
    }
    if (indice <= 0) return bucle ? fin : null;
    return Math.max(indice - vista, 0);
}

/** Lleva un índice a lo que se puede mostrar. */
export function acotar(indice: number, total: number, vista: number): number {
    if (!Number.isFinite(indice)) return 0;
    return Math.min(Math.max(Math.trunc(indice), 0), ultimoInicio(total, vista));
}

/**
 * Si los puntos entran: `páginas × 24 ≤ ancho − 2 × 12` (dos medios espacios de margen). Las flechas van en la barra de
 * arriba, no en la fila de los puntos: no se les reserva lugar. A 320 px entran 12 puntos; desde 13, el contador «3 / 13».
 */
export function entranPuntos(cuantas: number, ancho: number): boolean {
    if (!(ancho > 0)) return true;
    return cuantas * PUNTO_PX <= ancho - 2 * MEDIO_PX;
}

/** La diapositiva actual según la visibilidad que mide el `IntersectionObserver`: la primera visible en más de la mitad. */
export function actualDeVisibles(proporciones: readonly number[]): number | null {
    const i = proporciones.findIndex((p) => p >= 0.5);
    return i < 0 ? null : i;
}

/**
 * La plantilla del nombre de un punto a partir del punto modelo: su número (`n`) y el total pasan a `{n}` y `{total}`. El
 * primer número que vale `n` es el del punto y el último que vale `total`, el total. Sin números, el nombre queda tal cual.
 */
export function plantillaDe(nombre: string, n: number, total: number): string {
    const numeros = [...nombre.matchAll(/\d+/g)].map((m) => ({ v: Number(m[0]), i: m.index!, largo: m[0].length }));
    const delPunto = numeros.find((x) => x.v === n);
    const delTotal = [...numeros].reverse().find((x) => x.v === total && x !== delPunto);
    const cambios = [
        ...(delPunto ? [{ ...delPunto, por: '{n}' }] : []),
        ...(delTotal ? [{ ...delTotal, por: '{total}' }] : []),
    ].sort((a, b) => b.i - a.i);
    return cambios.reduce((s, c) => s.slice(0, c.i) + c.por + s.slice(c.i + c.largo), nombre);
}

export function llenarPlantilla(plantilla: string, n: number, total: number): string {
    return plantilla.replace('{n}', String(n)).replace('{total}', String(total));
}
