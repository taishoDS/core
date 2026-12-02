// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Medición del contrato de contraste en los tres pares (el contrato de los tres pares), sobre el CSS emitido:
 * par 1 (texto sobre su paso), par 2 (texto de la página sobre las superficies) y par 3 (el paso contra el contenedor).
 * Cada razón se mide sin redondear y en 8 bits (el CSS pasado a `#rrggbb`, o a P3 de 8 bits en gama ancha); vale la peor.
 */
import { linSrgbToLinP3, oklchToLinSrgb, resolveColor, SHADES, sweepSeeds, toHex, wcag, luminance } from './color-oracle.test.helper';
import type { Gamut, Mode, Oklch, Vars } from './color-oracle.test.helper';

export const CONTENEDORES = ['--color-background-100', '--color-background-200', '--color-gray-100'] as const;
/** Superficies sobre las que se apoya texto de la página, además de los contenedores (resaltado y resaltado fuerte). */
export const SUPERFICIES_TEXTO = [...CONTENEDORES, '--color-gray-200', '--color-gray-300'] as const;
export const TEXTOS_PAGINA = ['--ts-color-copy', '--ts-color-heading', '--ts-color-label', '--ts-color-btn', '--ts-color-subtle'] as const;
export const ESTADOS_DE_FABRICA = ['success', 'warning', 'info', 'danger'] as const;
export const SOLIDOS = ['solid', 'solid-hover', 'solid-active'] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const codificar = (x: number) => { const c = clamp01(x); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const decodificar = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const PESO_P3 = [0.22898296, 0.69174926, 0.07926778];

/** Luminancia de lo que pinta el navegador: cada canal codificado, redondeado a 8 bits y vuelto a lineal. */
export function luminanciaOcho(c: Oklch, gamut: Gamut): number {
    const lin = oklchToLinSrgb(c);
    const canales = gamut === 'srgb' ? lin : linSrgbToLinP3(lin);
    const [r, g, b] = canales.map((x) => decodificar(Math.round(codificar(x) * 255) / 255));
    return gamut === 'srgb' ? 0.2126 * r + 0.7152 * g + 0.0722 * b : PESO_P3[0] * r + PESO_P3[1] * g + PESO_P3[2] * b;
}

export interface Medida { sin: number; ocho: number; min: number }

export function medida(fg: Oklch, bg: Oklch, gamut: Gamut): Medida {
    const sin = wcag(luminance(fg), luminance(bg));
    const ocho = wcag(luminanciaOcho(fg, gamut), luminanciaOcho(bg, gamut));
    return { sin, ocho, min: Math.min(sin, ocho) };
}

export function medir(fg: string, bg: string, vars: Vars, mode: Mode, gamut: Gamut): Medida | null {
    const f = resolveColor(fg, vars, mode), b = resolveColor(bg, vars, mode);
    return f && b ? medida(f, b, gamut) : null;
}

export interface Par { par: 1 | 2 | 3; etiqueta: string; fg: string; bg: string; minimo: number }

/** Todos los pares del contrato que existen en `vars` (los de `--ts-color-*` sólo si el CSS es el del build, no el de `createTheme`). */
export function paresDelContrato(fams: string[], estados: string[], vars: Vars, mode: Mode, { modoMas = false, conTokens = true } = {}): Par[] {
    const p: Par[] = [];
    const tiene = (n: string) => vars.has(n);
    for (const c of fams) {
        p.push({ par: 1, etiqueta: `${c} 700 sobre 100`, fg: `--color-${c}-700`, bg: `--color-${c}-100`, minimo: 4.5 });
        for (const sh of SHADES) p.push({ par: 1, etiqueta: `${c}-${sh}-contrast`, fg: `--color-${c}-${sh}-contrast`, bg: `--color-${c}-${sh}`, minimo: 4.5 });
        for (const k of SOLIDOS) p.push({ par: 1, etiqueta: `${c}-${k}-contrast`, fg: `--color-${c}-${k}-contrast`, bg: `--color-${c}-${k}`, minimo: 4.5 });
        // El relleno sólido es indicador sólo si el anillo (`solid-border`) es del mismo color: si no, el indicador es el anillo.
        const solido = resolveColor(`--color-${c}-solid`, vars, mode), borde = resolveColor(`--color-${c}-solid-border`, vars, mode);
        const anillo = !borde || (!!solido && solido.l === borde.l && solido.c === borde.c && solido.h === borde.h);
        for (const bg of CONTENEDORES) {
            for (const t of ['solid-border', ...(anillo ? SOLIDOS : [])] as const) p.push({ par: 3, etiqueta: `${c}-${t} contra ${bg}`, fg: `--color-${c}-${t}`, bg, minimo: 3 });
            for (const sh of SHADES.slice(5)) p.push({ par: 3, etiqueta: `${c}-${sh} contra ${bg}`, fg: `--color-${c}-${sh}`, bg, minimo: 3 });
        }
        if (conTokens) for (const bg of ['100', '200']) for (const t of TEXTOS_PAGINA) p.push({ par: 2, etiqueta: `${t} sobre ${c}-${bg}`, fg: t, bg: `--color-${c}-${bg}`, minimo: modoMas ? 7 : 4.5 });
    }
    if (conTokens) {
        for (const bg of SUPERFICIES_TEXTO) {
            for (const t of TEXTOS_PAGINA) p.push({ par: 2, etiqueta: `${t} sobre ${bg}`, fg: t, bg, minimo: modoMas ? 7 : 4.5 });
            for (const e of estados) if (tiene(`--ts-color-${e}-text`)) p.push({ par: 2, etiqueta: `${e}-text sobre ${bg}`, fg: `--ts-color-${e}-text`, bg, minimo: modoMas ? 7 : 4.5 });
        }
        for (const e of estados) {
            p.push({ par: 1, etiqueta: `ts-color-${e}-contrast`, fg: `--ts-color-${e}-contrast`, bg: `--ts-color-${e}`, minimo: 4.5 });
            for (const bg of CONTENEDORES) p.push({ par: 3, etiqueta: `ts-color-${e} (franja) contra ${bg}`, fg: `--ts-color-${e}`, bg, minimo: 3 });
        }
        for (const t of ['--ts-color-field-border', '--ts-color-field-border-hover', '--ts-color-field-box-border', '--ts-color-field-box-border-hover']) for (const bg of CONTENEDORES) p.push({ par: 3, etiqueta: `${t.slice(11)} contra ${bg}`, fg: t, bg, minimo: 3 });
    }
    return p;
}

export interface Resultado { peor: Record<1 | 2 | 3, { valor: number; etiqueta: string }>; fallas: string[]; sinResolver: string[] }

export function evaluar(pares: Par[], vars: Vars, mode: Mode, gamut: Gamut, exigirTodo = true): Resultado {
    const r: Resultado = { peor: { 1: { valor: Infinity, etiqueta: '' }, 2: { valor: Infinity, etiqueta: '' }, 3: { valor: Infinity, etiqueta: '' } }, fallas: [], sinResolver: [] };
    for (const p of pares) {
        const m = medir(p.fg, p.bg, vars, mode, gamut);
        if (!m) { if (exigirTodo) r.sinResolver.push(p.etiqueta); continue; }
        if (m.min < r.peor[p.par].valor) r.peor[p.par] = { valor: m.min, etiqueta: p.etiqueta };
        if (m.min < p.minimo) r.fallas.push(`${p.etiqueta} = ${m.sin.toFixed(3)} (8 bits ${m.ocho.toFixed(3)}) < ${p.minimo}`);
    }
    return r;
}

/** Los tintes de los neutros del plan de pruebas: `c` × 12 tonos. */
export const TINTES = (cromas: number[]): { c: number; h: number }[] => cromas.flatMap((c) => Array.from({ length: 12 }, (_, i) => ({ c, h: i * 30 })));

/** `n` semillas del barrido, repartidas parejo, más los extremos de la prueba de P3. */
export function semillasRepresentativas(n: number): Record<string, string> {
    const todas = Object.entries(sweepSeeds());
    const paso = Math.max(1, Math.floor(todas.length / n));
    return {
        ...Object.fromEntries(todas.filter((_, i) => i % paso === 0)),
        p3verde: 'oklch(0.80 0.30 150)', p3magenta: 'oklch(0.65 0.31 330)', p3cian: 'oklch(0.85 0.17 200)',
        muyclara: 'oklch(0.97 0.02 100)', muyoscura: 'oklch(0.18 0.05 280)', gris: 'oklch(0.55 0 0)',
        amarillo: '#ffd400', limon: '#d4ff00', negro: '#000000', blanco: '#ffffff',
    };
}

export { toHex };
