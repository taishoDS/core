// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Contrato de contraste en los tres pares (el contrato de los tres pares) para el motor de paletas: los contenedores contra los que se mide un
 * indicador, el borde del relleno sólido (`--color-<c>-solid-border`) y la corrección del texto sobre cada paso a 8 bits. `palette.ts` sólo suma los ganchos.
 */
import { luminanceOklch, oklchToLinear, wcagRatio } from './color-math';
import type { Gamut } from './color-math';
import type { NeutralMap } from './neutrals';
import { neutrals } from './neutrals';
import { fmt, oklchToRgb, pickContrast, SHADES, toContrastNeutral, UMBRAL_AA } from './palette';
import type { ContrastNeutral, Mode, ModeSpec, PasosSolido, Scale, ScaleStep } from './palette';

/** Piso del contraste de un indicador (el relleno de un control, su borde, el aro de foco) contra cada contenedor: WCAG 2 1.4.11 y 2.4.13. */
export const UMBRAL_INDICADOR = 3;

/** Una superficie opaca sobre la que se apoya un color (`background-100`, `-200` y `gray-100`): su luminancia y la del CSS en 8 bits. */
export interface Contenedor { y: number; y8: number }

/** Luminancia WCAG del color tal como lo pinta el navegador: el CSS redondeado a 8 bits (sRGB, o Display-P3 en gama ancha). */
export function luminancia8(l: number, c: number, h: number, gamut: Gamut = 'srgb'): number {
    const lin = (v: number) => { const x = Math.round(Math.min(1, Math.max(0, v)) * 255) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    const cod = (v: number) => { const x = Math.min(1, Math.max(0, v)); return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055; };
    if (gamut === 'p3') {
        const [r, g, b] = oklchToLinear(l, c, h, 'p3').map((v) => lin(cod(v)));
        return 0.22898296 * r + 0.69174926 * g + 0.07926778 * b;
    }
    const { r, g, b } = oklchToRgb(l, c, h);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Una superficie neutra del modo (`gray-200`, `background-100`…) con los neutros efectivos del tema (el tinte incluido). */
export function superficieNeutra(mode: Mode, grupo: string, paso: string, eff?: { light: NeutralMap; dark: NeutralMap }): Contenedor {
    const o = toContrastNeutral('', eff?.[mode]?.[grupo]?.[paso], neutrals[mode][grupo][paso]);
    return { y: o.y, y8: luminancia8(o.l, o.c, o.h) };
}

/** Los tres contenedores del modo. */
export function contenedores(mode: Mode, eff?: { light: NeutralMap; dark: NeutralMap }): Contenedor[] {
    return [['background', '100'], ['background', '200'], ['gray', '100']].map(([grupo, paso]) => superficieNeutra(mode, grupo, paso, eff));
}

/** El peor contraste de un color (`oklch()`) contra los contenedores, medido sin redondear y en 8 bits, el CSS que pinta el navegador. */
export function contrasteContraContenedores(css: string, conts: Contenedor[], gamut: Gamut = 'srgb'): number {
    const o = toContrastNeutral('', css, css);
    const y = luminanceOklch(o.l, o.c, o.h), y8 = luminancia8(o.l, o.c, o.h, gamut);
    return Math.min(...conts.flatMap((c) => [wcagRatio(y, c.y), wcagRatio(y8, c.y8)]));
}

/** Lo mismo para un paso de la escala (sin pasar por el texto del CSS: un paso rehecho puede quedar fuera de gama). */
export function contrasteDelPaso(paso: Pick<ScaleStep, 'l' | 'c' | 'h' | 'y'>, conts: Contenedor[]): number {
    const y8 = luminancia8(+paso.l.toFixed(4), +paso.c.toFixed(4), +paso.h.toFixed(2));
    return Math.min(...conts.flatMap((c) => [wcagRatio(paso.y, c.y), wcagRatio(y8, c.y8)]));
}

/**
 * El paso que dibuja el borde del relleno sólido: el del sólido si el trío (reposo, hover y activo) llega a 3:1 contra cada contenedor; si no, el
 * primer paso, hacia el lado de más contraste con la página, que sí llega.
 */
export function pasoDelBorde(escala: Scale, pasos: PasosSolido, conts: Contenedor[]): number {
    const llega = (i: number) => contrasteDelPaso(escala.steps[i], conts) >= UMBRAL_INDICADOR;
    if (pasos.every(llega)) return pasos[0];
    for (let i = pasos[0] + 1; i < SHADES.length; i++) if (llega(i)) return i;
    return SHADES.length - 1;
}

/** El valor de `--color-<familia>-solid-border`: el sólido mismo, o el paso del anillo. */
export const tokenDelBorde = (name: string, solido: number, borde: number): string => `var(--color-${name}-${borde === solido ? 'solid' : SHADES[borde]})`;

/**
 * Par 1 también a 8 bits: el gancho de `buildScale` que, si el texto sobre un paso no llega a 4,5:1 con el color tal como queda en el CSS (sRGB o Display-P3
 * de 8 bits), lo aleja del texto lo mínimo que haga falta. Un color exacto con `seedFit: 'keep'` escrito por el tema (`keep`) no se mueve: es una salida
 * explícita y el build avisa (`seed-keep-low-contrast`). Sólo el motor del tema lo pide: el generador de paletas llama a `buildScale` sin él.
 */
export const corregirPasos = (pair: [ContrastNeutral, ContrastNeutral], gamut: Gamut, keep: boolean, despues?: (e: Scale, s: Solve, c: Ctx) => Scale) => (escala0: Scale, solve: Solve, ctx: Ctx): Scale => {
    const escala = despues ? despues(escala0, solve, ctx) : escala0;
    const { sp, k } = ctx;
    const lums = [luminanceOklch, (l: number, c: number, h: number) => luminancia8(l, c, h, gamut)];
    const texto = (l: number, c: number, h: number) => Math.min(...lums.map((lum) => { const Y = lum(l, c, h); return Math.max(...pair.map((n) => wcagRatio(Y, lum(n.l, n.c, n.h)))); }));
    const redondo = (s: { l: number; c: number; h: number }) => texto(+s.l.toFixed(4), +s.c.toFixed(4), +s.h.toFixed(2));
    let movido = false;
    const steps = escala.steps.map((s, i) => {
        if (i === k && !escala.adjusted && keep) return s;
        if ((i === k && !escala.adjusted ? texto(s.l, s.c, s.h) : redondo(s)) >= UMBRAL_AA) return s;
        let [L, C, H, Yt] = [s.l, s.c, s.h, s.y];
        for (let it = 0; it < 80 && redondo({ l: L, c: C, h: H }) < UMBRAL_AA; it++) {
            Yt = pickContrast(Yt, pair).neutral.y > Yt ? Yt * 0.997 - 0.0001 : Yt * 1.003 + 0.0001;
            [L, C, H] = solve(i, Yt);
        }
        if (i === k) movido = true;
        const y = luminanceOklch(L, C, H), { neutral, ratio } = pickContrast(y, pair);
        return { ...s, l: L, c: C, h: H, y, ratio: wcagRatio(y, sp.bgY), css: fmt(L, C, H), contrast: neutral.ref, contrastRatio: ratio };
    });
    return { ...escala, steps, adjusted: escala.adjusted || movido, dL: escala.adjusted || movido ? steps[k].l - (escala.adjusted ? escala.steps[k].l - escala.dL : escala.steps[k].l) : 0 };
};

type Solve = (i: number, Yt: number) => [number, number, number];
type Ctx = { sp: ModeSpec; isLight: boolean; k: number; adjusted: boolean };
