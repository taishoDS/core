// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Más contraste (`prefers-contrast: more`): lo que el motor de paletas (`palette.ts`) calcula para ese modo. El modo normal no se
 * toca: acá se elige el texto de cada paso con el par extremo, se rehacen los pasos medios (`adjust: 'scales'`) y se corre el sólido.
 */
import { luminanceOklch, wcagRatio } from './color-math';
import { fixedColors } from './neutrals';
import type { NeutralMap } from './neutrals';
import {
    buildScale, contrastNeutrals, solidoPrimario, fitDe, fmt, parseSeed, pickContrast, PRIMARIO_VARS, scaleToPalette, SHADES, solidoDePasos, toContrastNeutral, yFromRatio,
} from './palette';
import { contenedores, corregirPasos, pasoDelBorde, tokenDelBorde, UMBRAL_INDICADOR } from './palette-contrato';
import type { Contenedor } from './palette-contrato';
import type { ContrastNeutral, EscalasDeSemillas, Gamut, Mode, ModeSpec, Oklch, Shade, PasosSolido, PaletasPorModo, Scale, SeedFitChoice, SeedFitOpciones } from './palette';

/** Contraste del texto en el modo de más contraste (`prefers-contrast: more`): AAA, WCAG 2 1.4.6. */
export const UMBRAL_MAS = 7;
/** Piso de lo no textual en ese modo: contornos de controles y aro de foco (WCAG 2 1.4.11, 2.4.13). */
export const UMBRAL_NO_TEXTO = 3;

/**
 * Los neutros del texto en más contraste: el par de grises del modo (el mismo del modo normal) y el par extremo (`--color-white`
 * y `--color-black`). El gris extremo gana si llega a 7:1 (no se pone blanco puro sobre negro puro si no hace falta).
 */
export interface ParMas { gris: [ContrastNeutral, ContrastNeutral]; fijo: [ContrastNeutral, ContrastNeutral] }

export function contrastNeutralsMas(isDark: boolean, eff?: { light: NeutralMap; dark: NeutralMap }, fijos?: Partial<Record<'white' | 'black', string>>): ParMas {
    const f = { ...fixedColors, ...fijos };
    return {
        gris: contrastNeutrals(isDark, eff),
        fijo: [toContrastNeutral('var(--color-white)', f.white, fixedColors.white), toContrastNeutral('var(--color-black)', f.black, fixedColors.black)],
    };
}

export function pickMas(y: number, par: ParMas): { neutral: ContrastNeutral; ratio: number } {
    const g = pickContrast(y, par.gris);
    if (g.ratio >= UMBRAL_MAS) return g;
    const f = pickContrast(y, par.fijo);
    return f.ratio > g.ratio ? f : g;
}

/** `adjust: 'scales'` de más contraste: los neutros del texto, si el color de partida exacto (`seedFit: 'keep'`) se respeta y los contenedores contra los que los pasos 600 a 1000 siguen llegando a 3:1. */
export interface MasEscala { par: ParMas; keep: boolean; conts: Contenedor[] }

/**
 * `adjust: 'scales'`: el gancho que `buildScale` llama con la escala ya armada. Un paso que ningún texto lleva a 7:1 (la zona media) se rehace con el
 * mismo tono y croma, en el contraste contra el fondo más cercano desde el que el par extremo sí llega (`bajo`: lado claro en claro, oscuro en oscuro;
 * `alto`: el otro). Los pasos siguen en orden estricto: si dos quedan pegados, el libre se corre (y, si el pegado es el color exacto de `keep`, se
 * corren los anteriores). Los pasos 600 a 1000 son indicadores: el piso de 3:1 contra cada contenedor es una restricción del cálculo (el texto queda
 * en el mejor valor alcanzable, `more-contrast-low`, si 7:1 y 3:1 no caben a la vez).
 */
export const rehacerPasos = (mas: MasEscala) => (escala: Scale, solve: (i: number, Yt: number) => [number, number, number], { sp, isLight, k, adjusted }: { sp: ModeSpec; isLight: boolean; k: number; adjusted: boolean }): Scale => {
    const steps = [...escala.steps];
    const T = UMBRAL_MAS + 0.05, SEP = 1.1;
    const yMax = (Math.max(...mas.par.fijo.map((n) => n.y)) + 0.05) / T - 0.05;
    const yMin = T * (Math.min(...mas.par.fijo.map((n) => n.y)) + 0.05) - 0.05;
    const bajo = wcagRatio(isLight ? yMin : yMax, sp.bgY), alto = wcagRatio(isLight ? yMax : yMin, sp.bgY);
    const libre = (i: number) => !(mas.keep && i === k && !adjusted);
    const tocados = new Set<number>();
    const margen = UMBRAL_INDICADOR + 0.04;
    const yPiso = isLight
        ? Math.min(...mas.conts.flatMap((c) => [c.y, c.y8]).map((y) => (y + 0.05) / margen - 0.05))
        : Math.max(...mas.conts.flatMap((c) => [c.y, c.y8]).map((y) => margen * (y + 0.05) - 0.05));
    const piso = wcagRatio(yPiso, sp.bgY);
    const aplicar = (i: number, pedido: number) => {
        tocados.add(i);
        const r = i >= 5 ? Math.max(pedido, piso) : pedido;
        const [L, C, H] = solve(i, yFromRatio(r, sp.bgY, isLight));
        const y = luminanceOklch(L, C, H);
        steps[i] = { ...steps[i], l: L, c: C, h: H, y, ratio: wcagRatio(y, sp.bgY), css: fmt(L, C, H) };
    };
    steps.forEach((s, i) => {
        if (pickMas(s.y, mas.par).ratio >= UMBRAL_MAS || !libre(i)) return;
        aplicar(i, Math.abs(Math.log(s.ratio / bajo)) <= Math.abs(Math.log(alto / s.ratio)) ? bajo : alto);
    });
    for (let i = 1; i < steps.length; i++) {
        if (steps[i].ratio >= steps[i - 1].ratio * SEP || !(tocados.has(i) || tocados.has(i - 1))) continue;
        if (libre(i)) { const x = steps[i - 1].ratio * SEP; aplicar(i, x <= bajo ? x : Math.max(x, alto)); }
        else for (let j = i - 1; j >= 0 && steps[j].ratio * SEP > steps[j + 1].ratio; j--) { const x = steps[j + 1].ratio / SEP; aplicar(j, x >= alto ? x : Math.min(x, bajo)); }
    }
    return escalaMas({ ...escala, steps }, mas.par);
};

/** `adjust: 'aliases'`: la misma escala con el texto de cada paso elegido para más contraste. */
export function escalaMas(scale: Scale, par: ParMas): Scale {
    return { ...scale, steps: scale.steps.map((s) => { const { neutral, ratio } = pickMas(s.y, par); return { ...s, contrast: neutral.ref, contrastRatio: ratio }; }) };
}

/**
 * Más contraste: el sólido de la familia sube a 7:1 corriéndose, como mucho, un paso (hacia el lado que da el texto: texto claro,
 * paso más oscuro). Sin mejora posible, o con `keep`, queda el del modo normal. `escala` ya trae el texto elegido para más contraste.
 */
export function pasosDelSolidoMas(normal: PasosSolido, escala: Scale, par: ParMas, mode: Mode, esWarning: boolean, keep: boolean, conts: Contenedor[]): PasosSolido {
    void par; void mode; void conts;
    if (keep) return normal;
    const ratio = (i: number) => escala.steps[i].contrastRatio;
    // El trío: reposo, hover y activo en pasos distintos y siempre en el mismo sentido (más oscuro en claro; en el 800 en adelante se vuelve hacia el medio).
    const trio = (m: number): PasosSolido => (m >= 8 ? [m, m - 1, m - 2] : [m, m + 1, m + 2]);
    const minimo = (t: PasosSolido) => Math.min(...t.map(ratio));
    if (!esWarning && minimo(normal) >= UMBRAL_MAS) return normal;
    // Se prueban las dos direcciones (relleno oscuro con texto claro y relleno claro con texto oscuro): gana el trío que llega a 7:1 y deja el relleno más
    // cerca del color del modo normal. El 3:1 contra la página ya no ata al relleno: lo cubre el anillo (`solid-border`), que se vuelve a elegir.
    const n = normal[0];
    const candidatos = SHADES.map((_, i) => trio(i)).filter((t) => t.every((i) => i >= 0 && i < SHADES.length) && new Set(t).size === 3);
    const llega = candidatos.filter((t) => minimo(t) >= UMBRAL_MAS);
    if (llega.length) {
        return llega.reduce((mejor, t) => (Math.abs(escala.steps[t[0]].l - escala.steps[n].l) < Math.abs(escala.steps[mejor[0]].l - escala.steps[n].l) ? t : mejor));
    }
    // Ninguno llega: el que más se acerca, y entre iguales el más cercano al color normal.
    return candidatos.reduce((mejor, t) => (minimo(t) > minimo(mejor) + 1e-9 || (Math.abs(minimo(t) - minimo(mejor)) <= 1e-9 && Math.abs(escala.steps[t[0]].l - escala.steps[n].l) < Math.abs(escala.steps[mejor[0]].l - escala.steps[n].l)) ? t : mejor));
}

/** Lo que devuelven las paletas de más contraste: como las del modo normal, más los pasos del sólido, el normal y el de más contraste. */
export type PaletasMas = PaletasPorModo & { escalas: EscalasDeSemillas; pasos: Record<string, Record<Mode, { normal: PasosSolido; mas: PasosSolido }>> };

/** Opciones de más contraste: la estrategia, `moreContrast.seedFit` y los blancos y negros fijos del tema. */
export interface MasOpciones { adjust: 'aliases' | 'scales'; fit?: Record<string, SeedFitChoice>; fijos?: Partial<Record<'white' | 'black', string>> }

const escalaDeMas = (seed: Oklch, name: string, modo: Mode, gamut: Gamut, eff: { light: NeutralMap; dark: NeutralMap }, opciones: SeedFitOpciones, mas: MasOpciones, normal?: Scale): { escala: Scale; par: ParMas; conts: Contenedor[] } => {
    const par = contrastNeutralsMas(modo === 'dark', eff, mas.fijos);
    const conts = contenedores(modo, eff);
    if (mas.adjust === 'scales' || !normal) {
        const escala = buildScale(seed, modo, gamut, par.gris, fitDe(name, modo, opciones), corregirPasos(par.gris, gamut, opciones.fit?.[name] === 'keep', rehacerPasos({ par, keep: mas.fit?.[name] === 'keep', conts })));
        return { escala, par, conts };
    }
    return { escala: escalaMas(normal, par), par, conts };
};

/** La paleta de cada familia en más contraste, con la misma forma que `paletasDeSemillas`. `normal`: lo que esa función devolvió. */
export function paletasDeSemillasMas(seeds: Record<string, string>, eff: { light: NeutralMap; dark: NeutralMap }, gamut: Gamut, opciones: SeedFitOpciones, mas: MasOpciones, normal: PaletasPorModo & { escalas: EscalasDeSemillas }, segunBordes?: EscalasDeSemillas): PaletasMas {
    const out: PaletasMas = { light: {}, dark: {}, escalas: {}, pasos: {} };
    for (const [name, hex] of Object.entries(seeds)) {
        const seed = parseSeed(hex);
        const keep = mas.fit?.[name] === 'keep';
        const hechas = (['light', 'dark'] as const).map((modo) => {
            const { escala, par, conts } = escalaDeMas(seed, name, modo, gamut, eff, opciones, mas, normal.escalas[name][modo]);
            const pal = normal[modo][name];
            const paso = (k: string) => SHADES.indexOf(pal[k].replace(/^var\(--color-.+-(\d+)\)$/, '$1') as Shade);
            const pasos = pasosDelSolidoMas([paso('solid'), paso('solid-hover'), paso('solid-active')], escala, par, modo, name === 'warning', keep, conts);
            const borde = segunBordes?.[name]?.bordes?.[modo] ?? pasoDelBorde(escala, pasos, conts);
            return { escala, borde, pasos: { normal: [paso('solid'), paso('solid-hover'), paso('solid-active')] as PasosSolido, mas: pasos }, paleta: { ...scaleToPalette(escala), ...solidoDePasos(name, escala, pasos), 'solid-border': tokenDelBorde(name, pasos[0], borde) } };
        });
        out.light[name] = hechas[0].paleta;
        out.dark[name] = hechas[1].paleta;
        out.escalas[name] = { light: hechas[0].escala, dark: hechas[1].escala, bordes: { light: hechas[0].borde, dark: hechas[1].borde } };
        out.pasos[name] = { light: hechas[0].pasos, dark: hechas[1].pasos };
    }
    return out;
}

/** El primario con literal (`primary` del tema) en más contraste, con la forma de `solidoPrimario`. */
export function solidoPrimarioMas(semilla: string, eff: { light: NeutralMap; dark: NeutralMap }, gamut: Gamut, opciones: SeedFitOpciones, mas: MasOpciones, normal: ReturnType<typeof solidoPrimario>, segunBordes?: EscalasDeSemillas): ReturnType<typeof solidoPrimario> & { pasos: Record<Mode, { normal: PasosSolido; mas: PasosSolido }> } {
    const seed = parseSeed(semilla);
    const keep = mas.fit?.primary === 'keep';
    const hechas = (['light', 'dark'] as const).map((modo) => {
        const { escala, par, conts } = escalaDeMas(seed, 'primary', modo, gamut, eff, opciones, mas, normal.escalas[modo]);
        const paso = (k: string) => normal.escalas[modo].steps.findIndex((s) => s.css === normal[modo][k]);
        const delNormal: PasosSolido = [paso('solid'), paso('solid-hover'), paso('solid-active')];
        const pasos = pasosDelSolidoMas(delNormal, escala, par, modo, false, keep, conts);
        const borde = segunBordes?.primary?.bordes?.[modo] ?? pasoDelBorde(escala, pasos, conts);
        const literales: Record<string, string> = {};
        PRIMARIO_VARS.forEach((k, i) => { literales[k] = escala.steps[pasos[i]].css; literales[`${k}-contrast`] = escala.steps[pasos[i]].contrast; });
        literales['solid-border'] = borde === pasos[0] ? 'var(--color-primary-solid)' : escala.steps[borde].css;
        return { escala, borde, literales, pasos: { normal: delNormal, mas: pasos } };
    });
    return { light: hechas[0].literales, dark: hechas[1].literales, escalas: { light: hechas[0].escala, dark: hechas[1].escala, bordes: { light: hechas[0].borde, dark: hechas[1].borde } }, pasos: { light: hechas[0].pasos, dark: hechas[1].pasos } };
}

export function paletasDePrimarioMas(semilla: string | undefined, eff: { light: NeutralMap; dark: NeutralMap }, gamut: Gamut, opciones: SeedFitOpciones, mas: MasOpciones, normal: PaletasPorModo & { escalas: EscalasDeSemillas }, segunBordes?: EscalasDeSemillas): PaletasMas {
    if (semilla === undefined) return { ...normal, pasos: {} };
    const { light, dark, escalas, pasos } = solidoPrimarioMas(semilla, eff, gamut, opciones, mas, { light: normal.light.primary, dark: normal.dark.primary, escalas: normal.escalas.primary }, segunBordes);
    return { light: { primary: light }, dark: { primary: dark }, escalas: { primary: escalas }, pasos: { primary: pasos } };
}

