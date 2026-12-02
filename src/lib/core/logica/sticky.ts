// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).

/** Valor de `--ts-sticky-offset`: la suma de lo que ocupan los elementos pegajosos, o `null` si no hay ninguno (la variable se quita). */
/** Dónde se pega cada uno (en orden de documento): la suma de los que tiene antes. Sale en `--ts-sticky-top` de cada elemento. */
export function arribas(altos: readonly number[]): number[] {
    return altos.map((_, i) => altos.slice(0, i).reduce((total, alto) => total + Math.ceil(alto), 0));
}

export function offsetTotal(altos: readonly number[]): string | null {
    const suma = altos.reduce((total, alto) => total + Math.ceil(alto), 0);
    return suma > 0 ? `${suma}px` : null;
}
