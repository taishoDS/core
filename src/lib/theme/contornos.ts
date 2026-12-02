// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Contorno de los controles sin relleno (campos, interruptor apagado): el gris opaco que el motor elige MIDIENDO contra los
 * contenedores del tema (`background-100`, `-200` y `gray-100`) y el riel del interruptor apagado, no un gris fijo. Llega a 3:1 (WCAG 2 1.4.11) en cada modo.
 */
import type { NeutralMap } from './neutrals';
import { neutrals } from './neutrals';
import { SHADES, toContrastNeutral } from './palette';
import type { Mode } from './palette';
import { luminanceOklch } from './color-math';
import { contenedores, contrasteContraContenedores, luminancia8, superficieNeutra, UMBRAL_INDICADOR } from './palette-contrato';
import type { Contenedor } from './palette-contrato';
import { luzOscuro } from './opciones';

/** Los grises que se prueban, del 600 al 1000: un contorno más claro que el 600 no se ve como borde de un control. */
const DESDE = SHADES.indexOf('600');

export interface PasoContorno {
    /** Paso de `gray` del contorno en reposo; el hover es el siguiente. */
    reposo: number;
    hover: number;
    /** `false` si ni `gray-1000` llega a 3:1 (grises fijados a mano que no lo permiten). */
    llega: boolean;
    /** El peor contraste del paso elegido contra los contenedores. */
    ratio: number;
}

/** El relleno del riel del interruptor apagado (`highlight-strong`: `gray-200` en claro, `gray-300` en oscuro): el contorno del interruptor también lo delimita a él. */
export const RIEL = { light: '200', dark: '300' } as const;

export function pasoDeContorno(mode: Mode, eff: { light: NeutralMap; dark: NeutralMap }): PasoContorno {
    const conts = [...contenedores(mode, eff), superficieNeutra(mode, 'gray', RIEL[mode], eff)];
    const medir = (i: number): number => {
        try { return contrasteContraContenedores(eff[mode].gray[SHADES[i]], conts); } catch { return 0; }
    };
    for (let i = DESDE; i < SHADES.length; i++) {
        const ratio = medir(i);
        if (ratio >= UMBRAL_INDICADOR) return { reposo: i, hover: Math.min(i + 1, SHADES.length - 1), llega: true, ratio };
    }
    const ultimo = SHADES.length - 1;
    return { reposo: ultimo, hover: ultimo, llega: false, ratio: medir(ultimo) };
}

const gris = (i: number) => `var(--color-gray-${SHADES[i]})`;

/** Los tokens `--ts-color-field-border` y `--ts-color-field-border-hover` del tema, con `light-dark()` si cada modo elige un paso distinto. */
export function contornoDeCampo(eff: { light: NeutralMap; dark: NeutralMap }): { reposo: string; hover: string; claro: PasoContorno; oscuro: PasoContorno } {
    const claro = pasoDeContorno('light', eff), oscuro = pasoDeContorno('dark', eff);
    return { reposo: luzOscuro(gris(claro.reposo), gris(oscuro.reposo)), hover: luzOscuro(gris(claro.hover), gris(oscuro.hover)), claro, oscuro };
}

/** Cuánto pesa el gris del paso en la mezcla suave del contorno de la caja de campo (el resto es el paso más claro): 600 al 80 % con 500 al 20 %. */
export const PESO_SUAVE = 80;

/** Mezcla `color-mix(in oklab, a peso%, b)` de dos grises del tema, tal como la calcula el navegador, como `oklch()` para medirla. */
function mezclaOklab(a: string, b: string, peso: number): string {
    const [x, y] = [a, b].map((v) => { const o = toContrastNeutral('', v, v); return { L: o.l, a: o.c * Math.cos((o.h * Math.PI) / 180), b: o.c * Math.sin((o.h * Math.PI) / 180) }; });
    const k = peso / 100, m = { L: x.L * k + y.L * (1 - k), a: x.a * k + y.a * (1 - k), b: x.b * k + y.b * (1 - k) };
    return `oklch(${m.L.toFixed(5)} ${Math.hypot(m.a, m.b).toFixed(5)} ${(((Math.atan2(m.b, m.a) * 180) / Math.PI) + 360) % 360})`;
}

const mezcla = (i: number, j: number, peso: number) => `color-mix(in oklab, var(--color-gray-${SHADES[i]}) ${peso}%, var(--color-gray-${SHADES[j]}))`;

export interface ContornoCajaModo {
    reposo: string;
    hover: string;
    /** `false` si ni `gray-1000` llega a 3:1 contra los contenedores. */
    llega: boolean;
    /** El peor contraste del contorno en reposo contra los contenedores. */
    ratio: number;
}

/**
 * Contorno de la caja de campo (Input, Textarea, Select, Combobox, DatePicker, NumberInput…): el gris MÁS CLARO que llega a 3:1 contra los tres
 * contenedores (`background-100`, `-200` y `gray-100`). Prueba, de `gray-600` hacia arriba, primero la mezcla suave del paso con el anterior
 * (`PESO_SUAVE`) y después el paso entero: el piso (3:1) manda sobre la claridad. El hover es el punto medio con el paso siguiente (o el paso
 * siguiente, si el reposo es un paso entero). No cuenta el riel del interruptor: ese contorno es `--ts-color-field-border`.
 */
export function contornoDeCajaModo(mode: Mode, eff: { light: NeutralMap; dark: NeutralMap }, effP3: { light: NeutralMap; dark: NeutralMap } = eff): ContornoCajaModo {
    const contsS = contenedores(mode, eff);
    // En Display-P3 los neutros (con tinte fuerte) y el CSS de 8 bits cambian: el piso vale en las dos gamas, con los grises de cada una.
    const contsP: Contenedor[] = [['background', '100'], ['background', '200'], ['gray', '100']].map(([g, p]) => {
        const o = toContrastNeutral('', effP3[mode]?.[g]?.[p], neutrals[mode][g][p]);
        return { y: luminanceOklch(o.l, o.c, o.h), y8: luminancia8(o.l, o.c, o.h, 'p3') };
    });
    const grisS = (i: number) => eff[mode].gray[SHADES[i]], grisP = (i: number) => effP3[mode].gray[SHADES[i]];
    const medir = (css: (gris: (i: number) => string) => string): number => {
        try { return Math.min(contrasteContraContenedores(css(grisS), contsS), contrasteContraContenedores(css(grisP), contsP, 'p3')); } catch { return 0; }
    };
    const ultimo = SHADES.length - 1;
    for (let i = DESDE; i < SHADES.length; i++) {
        const suave = medir((g) => mezclaOklab(g(i), g(i - 1), PESO_SUAVE));
        if (suave >= UMBRAL_INDICADOR) return { reposo: mezcla(i, i - 1, PESO_SUAVE), hover: i === ultimo ? `var(--color-gray-${SHADES[i]})` : mezcla(i, i + 1, 50), llega: true, ratio: suave };
        const entero = medir((g) => g(i));
        if (entero >= UMBRAL_INDICADOR) return { reposo: `var(--color-gray-${SHADES[i]})`, hover: `var(--color-gray-${SHADES[Math.min(i + 1, ultimo)]})`, llega: true, ratio: entero };
    }
    return { reposo: `var(--color-gray-${SHADES[ultimo]})`, hover: `var(--color-gray-${SHADES[ultimo]})`, llega: false, ratio: medir((g) => g(ultimo)) };
}

/** Los tokens `--ts-color-field-box-border` y `-hover` del tema, con `light-dark()` si cada modo elige distinto. */
export function contornoDeCaja(eff: { light: NeutralMap; dark: NeutralMap }, effP3: { light: NeutralMap; dark: NeutralMap } = eff): { reposo: string; hover: string; claro: ContornoCajaModo; oscuro: ContornoCajaModo } {
    const claro = contornoDeCajaModo('light', eff, effP3), oscuro = contornoDeCajaModo('dark', eff, effP3);
    return { reposo: luzOscuro(claro.reposo, oscuro.reposo), hover: luzOscuro(claro.hover, oscuro.hover), claro, oscuro };
}

/**
 * Más contraste: el primer gris de 700 a 1000 que llega a `minimo` (7:1) contra todas las `superficies` dadas. El texto sutil se mide contra la peor
 * superficie donde se usa (los tres contenedores y los dos resaltados); el placeholder, contra el fondo del campo. Si ninguno llega, `gray-1000`.
 */
export function pasoDeTexto(mode: Mode, eff: { light: NeutralMap; dark: NeutralMap }, superficies: Contenedor[], minimo = 7): number {
    for (let i = SHADES.indexOf('700'); i < SHADES.length; i++) {
        try { if (contrasteContraContenedores(eff[mode].gray[SHADES[i]], superficies) >= minimo) return i; } catch { /* gris que no se puede medir: sigue */ }
    }
    return SHADES.length - 1;
}

/** Las superficies sobre las que se apoya el texto sutil: los tres contenedores y los resaltados (`gray-200` y `gray-300`). */
export const superficiesDeTexto = (mode: Mode, eff: { light: NeutralMap; dark: NeutralMap }): Contenedor[] => [
    ...contenedores(mode, eff),
    ...['200', '300'].map((p) => superficieNeutra(mode, 'gray', p, eff)),
];
