// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { TipoToken, ValorToken } from '../lib/theme/theme-def';

/** El valor de la densidad cómoda (el único, si el token no distingue densidad). */
export const comodo = (v: ValorToken): string => (typeof v === 'string' ? v : v.comfortable);

/** El valor de la densidad compacta (el mismo que el cómodo, si el token no distingue densidad). */
export const compacto = (v: ValorToken): string => (typeof v === 'string' ? v : v.compact);

/** Los textos que lleva un valor, para validarlos uno por uno. Con otra forma, el valor tal cual (lo rechaza `validarValor`). */
export function partesDe(v: unknown): Array<[sufijo: string, valor: unknown]> {
    if (typeof v === 'object' && v !== null && !Array.isArray(v)) return [['.comfortable', (v as Record<string, unknown>).comfortable], ['.compact', (v as Record<string, unknown>).compact]];
    return [['', v]];
}

const FUNCION = /^(?:var|calc|min|max|clamp|env)\(.*\)$/s;
const MEDIDA = /^-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|ch|ex|lh|rlh|%|vw|vh|vmin|vmax|dvw|dvh|svw|svh|lvw|lvh|cqw|cqh|cqi|cqb|cqmin|cqmax)?$/;
const DURACION = /^(?:\d+\.?\d*|\.\d+)(?:ms|s)$/;
const COLOR_FUNCION = /^(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|var)\(.*\)$/s;
const COLOR_HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const COLOR_PALABRA = new Set(['transparent', 'currentcolor', 'inherit']);

/** Si el texto es un valor de ese tipo (sin evaluar `var()` ni `calc()`: dejan pasar lo que no pueden resolver). */
export function concuerdaTipo(tipo: TipoToken, valor: string): boolean {
    const v = valor.trim();
    if (tipo === 'color') return COLOR_HEX.test(v) || COLOR_FUNCION.test(v) || COLOR_PALABRA.has(v.toLowerCase());
    if (FUNCION.test(v)) return true;
    if (tipo === 'length') return MEDIDA.test(v) && (/[a-z%]$/i.test(v) || Number(v) === 0);
    return DURACION.test(v);
}
