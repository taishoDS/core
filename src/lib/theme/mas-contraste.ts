// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Modo de más contraste (`prefers-contrast: more`): el cálculo que comparten el build (`resolveThemeTokens`) y el runtime
 * (`createTheme`). Devuelve sólo lo que cambia respecto del modo normal, como declaraciones `[nombre, claro, oscuro]`, y los
 * avisos. Quién lo escribe (bloque `@media` del tokens/{tema}.css o regla del CSSStyleSheet) lo decide cada borde.
 */
import { luminanceOklch, wcagRatio } from './color-math';
import type { NeutralMap } from './neutrals';
import { getLuminance, oklchToRgb, parseSeed, SHADES } from './palette';
import { contenedores, contrasteDelPaso } from './palette-contrato';
import { pasoDeTexto, superficiesDeTexto } from './contornos';
import { paletasDePrimarioMas, paletasDeSemillasMas, UMBRAL_MAS, UMBRAL_NO_TEXTO } from './palette-mas';
import type { EscalasDeSemillas, Mode, PaletasPorModo, Scale, SeedFitChoice } from './palette';
import { brazoDeModo } from './sin-light-dark';
import type { ThemeDef } from './theme-def';

export { MEDIA_MAS } from './modo-contraste';
export type { ContrastMode } from './modo-contraste';

export type VarMas = readonly [nombre: string, claro: string, oscuro: string];
export type Estrategia = 'aliases' | 'scales';

export interface ParMedido { token: string; ratio: number; normal: number }
/** Algún par de texto no llega a 7:1 en más contraste (el mejor valor alcanzable, nunca bajo el del modo normal). Una línea por tema y modo. */
export interface ParamsMasBajo { theme: string; mode: Mode; adjust: Estrategia; pairs: ParMedido[]; total: number }
/** Una familia con `seedFit: 'keep'` y sin entrada en `moreContrast.seedFit` se movió: ganó el contraste. `moved`: el valor nuevo. */
export interface ParamsMasMovida { theme: string; color: string; seed: string; mode: Mode; adjust: Estrategia; moved: string; text: number; textMore: number }
/** Un literal del tema no llega a su piso en más contraste y se usó el del motor. `target`: 7 (texto) o 3 (no textual). */
export interface ParamsMasLiteral { theme: string; mode: Mode; key: string; value: string; ratio: number; target: 3 | 7; used: string }
export type AvisoMas =
    | { code: 'more-contrast-low'; params: ParamsMasBajo }
    | { code: 'more-contrast-seed-moved'; params: ParamsMasMovida }
    | { code: 'more-contrast-override'; params: ParamsMasLiteral };

export interface EntradaMas {
    /** Nombre del tema para los avisos (`runtime` en `createTheme`). */
    tema: string;
    /** Lo que escribió el consumidor: de acá salen `seedFit`, `moreContrast`, `focusRing` y los literales de `semantic`. */
    def: ThemeDef;
    /** El tema efectivo: sin sus overrides si es `locked`. */
    ov: Partial<ThemeDef>;
    eff: { light: NeutralMap; dark: NeutralMap };
    effP3: { light: NeutralMap; dark: NeutralMap };
    seeds: Record<string, string>;
    primaria?: string;
    /** Lo que ya calculó el modo normal: las paletas (con escalas) de sRGB y de P3, de las semillas y del primario. */
    normal: { srgb: PaletasPorModo & { escalas: EscalasDeSemillas }; prim: PaletasPorModo & { escalas: EscalasDeSemillas }; p3: PaletasPorModo & { escalas: EscalasDeSemillas }; primP3: PaletasPorModo & { escalas: EscalasDeSemillas } };
    /** Estados del tema; `custom`: no es uno de fábrica (sin los tokens `-text` ni la franja alias de la paleta). */
    estados: { nombre: string; custom: boolean }[];
    /** `createTheme`: el tema se monta sobre un tokens/{base}.css que ya trae el bloque; sólo se repite lo que el tema pisa. */
    soloTema: boolean;
}

export interface MasResuelto { root: VarMas[]; p3: VarMas[]; avisos: AvisoMas[] }

const MODOS: Mode[] = ['light', 'dark'];
const GRIS_FUERTE = 'var(--color-gray-1000)';

export type Rgb = { r: number; g: number; b: number };

/** Luminancia de un color CSS (`oklch()` o hex); con alfa, mezclado en sRGB sobre `fondo`, como lo pinta el navegador. */
const yDe = (css: string, fondo?: Rgb): number | undefined => {
    try {
        const alfa = /^oklch\(\s*(.+?)\s*\/\s*([\d.]+%?)\s*\)$/.exec(css.trim());
        if (alfa && fondo) {
            const o = parseSeed(`oklch(${alfa[1]})`), a = alfa[2].endsWith('%') ? parseFloat(alfa[2]) / 100 : parseFloat(alfa[2]);
            const c = oklchToRgb(o.l, o.c, o.h);
            return getLuminance(a * c.r + (1 - a) * fondo.r, a * c.g + (1 - a) * fondo.g, a * c.b + (1 - a) * fondo.b);
        }
        const o = parseSeed(css);
        return luminanceOklch(o.l, o.c, o.h);
    } catch { return undefined; }
};

export type Colores = Record<Mode, Record<string, Record<string, string>>>;

/** La luminancia de un color escrito como CSS, si se puede medir: `oklch()`, hex, `light-dark()` y `var(--color-…)` de la paleta. */
export function medir(valor: string, modo: Mode, colores: Colores, fijos: Partial<Record<'white' | 'black', string>>, fondo: Rgb, prof = 0): number | undefined {
    if (prof > 6) return undefined;
    let v = valor.trim();
    if (v.includes('light-dark(')) v = brazoDeModo(v, modo === 'light' ? 0 : 1);
    const fijo = /^var\(--color-(white|black)\)$/.exec(v);
    if (fijo) return yDe(fijos[fijo[1] as 'white' | 'black'] ?? (fijo[1] === 'white' ? 'oklch(1 0 0)' : 'oklch(0 0 0)'));
    const ref = Object.keys(colores[modo]).find((f) => v.startsWith(`var(--color-${f}-`) && v.endsWith(')'));
    if (ref) {
        const clave = v.slice(`var(--color-${ref}-`.length, -1);
        const siguiente = colores[modo][ref][clave];
        return siguiente === undefined ? undefined : medir(siguiente, modo, colores, fijos, fondo, prof + 1);
    }
    return yDe(v, fondo);
}

const igual = (a: readonly [string, string], b: readonly [string, string]) => a[0] === b[0] && a[1] === b[1];

export function masContraste(e: EntradaMas): MasResuelto {
    const { def, ov, eff, effP3, seeds, primaria, normal, estados, tema } = e;
    const mc = def.locked ? undefined : def.moreContrast;
    const adjust: Estrategia = mc?.adjust ?? 'aliases';
    const fitMas = mc?.seedFit as Record<string, SeedFitChoice> | undefined;
    const fijos = ov.neutral?.fixed ?? {};
    const opciones = { fit: def.seedFit };
    const mo = { adjust, fit: fitMas, fijos };
    const masS = paletasDeSemillasMas(seeds, eff, 'srgb', opciones, mo, normal.srgb);
    const masPrim = paletasDePrimarioMas(primaria, eff, 'srgb', opciones, mo, normal.prim);
    const masP3S = paletasDeSemillasMas(seeds, effP3, 'p3', { ...opciones, segun: normal.srgb.escalas }, mo, normal.p3, masS.escalas);
    const masPrimP3 = paletasDePrimarioMas(primaria, effP3, 'p3', { ...opciones, segun: normal.prim.escalas }, mo, normal.primP3, masPrim.escalas);

    const unir = (a: PaletasPorModo, b: PaletasPorModo): PaletasPorModo => ({ light: { ...a.light, ...b.light }, dark: { ...a.dark, ...b.dark } });
    const nS = unir(normal.srgb, normal.prim), nP = unir(normal.p3, normal.primP3);
    const mS = unir(masS, masPrim), mP = unir(masP3S, masPrimP3);

    const root: VarMas[] = [];
    const p3: VarMas[] = [];
    for (const [fam, pal] of Object.entries(mS.light)) {
        for (const clave of Object.keys(pal)) {
            const nombre = `--color-${fam}-${clave}`;
            const ns = [nS.light[fam][clave], nS.dark[fam][clave]] as const, ms = [mS.light[fam][clave], mS.dark[fam][clave]] as const;
            const np = [nP.light[fam][clave], nP.dark[fam][clave]] as const, mp = [mP.light[fam][clave], mP.dark[fam][clave]] as const;
            if (!igual(ns, ms)) root.push([nombre, ms[0], ms[1]]);
            if (!igual(mp, igual(ns, ms) ? np : ms)) p3.push([nombre, mp[0], mp[1]]);
        }
    }

    const escalasMas: EscalasDeSemillas = { ...masS.escalas, ...masPrim.escalas };
    const colores: Colores = {
        light: { ...eff.light, ...mS.light },
        dark: { ...eff.dark, ...mS.dark },
    };
    const bgRgb = (modo: Mode): Rgb => { try { const o = parseSeed(eff[modo].background?.['100'] ?? ''); return oklchToRgb(o.l, o.c, o.h); } catch { return modo === 'light' ? { r: 1, g: 1, b: 1 } : { r: 0.12, g: 0.12, b: 0.12 }; } };
    const avisos: AvisoMas[] = [];

    // Contornos de estado: el primer paso opaco que mide 3:1 contra cada contenedor (`background-100`, `-200` y `gray-100`). La franja y el texto
    // de color suben un paso respecto del modo normal (700 y 800); los estados propios, que no tienen `-text`, sólo la franja.
    const conts = { light: contenedores('light', eff), dark: contenedores('dark', eff) };
    for (const { nombre, custom } of estados) {
        const escala = escalasMas[nombre];
        if (!escala) continue;
        const paso = (modo: Mode) => {
            const i = escala[modo].steps.findIndex((s, j) => j > 0 && contrasteDelPaso(s, conts[modo]) >= UMBRAL_NO_TEXTO + 0.05);
            return SHADES[i < 0 ? SHADES.length - 1 : i];
        };
        const claro = `var(--color-${nombre}-${paso('light')})`, oscuro = `var(--color-${nombre}-${paso('dark')})`;
        root.push([`--ts-color-${nombre}-border`, claro, oscuro]);
        if (!e.soloTema) {
            root.push([`--ts-color-${nombre}`, `var(--color-${nombre}-700)`, `var(--color-${nombre}-700)`]);
            root.push([`--ts-color-${nombre}-contrast`, `var(--color-${nombre}-700-contrast)`, `var(--color-${nombre}-700-contrast)`]);
            if (!custom) root.push([`--ts-color-${nombre}-text`, `var(--color-${nombre}-800)`, `var(--color-${nombre}-800)`]);
        }
    }

    // Literales del tema: se miden y se respetan si llegan; si no, se usa el del motor y se avisa. Sin literal, el motor pone el suyo.
    /** El texto sutil y el placeholder en más contraste: el primer gris que llega a 7:1 contra la peor superficie donde se usa (sutil) o contra el fondo del campo (placeholder). */
    const gris = (i: number) => `var(--color-gray-${SHADES[i]})`;
    const sutil: [string, string] = [gris(pasoDeTexto('light', eff, superficiesDeTexto('light', eff))), gris(pasoDeTexto('dark', eff, superficiesDeTexto('dark', eff)))];
    const placeholder: [string, string] = [gris(pasoDeTexto('light', eff, [conts.light[0]])), gris(pasoDeTexto('dark', eff, [conts.dark[0]]))];
    const traslucido = (v: string) => /grayAlpha|\/\s*[\d.]+%?\s*\)|color-mix|rgba|transparent/i.test(v);

    // Las insignias sutiles de los colores del tema (brand, accent…) dibujan su anillo con el mismo criterio: el primer paso que mide 3:1.
    for (const fam of Object.keys(seeds)) {
        const escala = escalasMas[fam];
        if (!escala || estados.some((x) => x.nombre === fam)) continue;
        const paso = (modo: Mode) => { const i = escala[modo].steps.findIndex((s, j) => j > 0 && contrasteDelPaso(s, conts[modo]) >= UMBRAL_NO_TEXTO + 0.05); return `var(--color-${fam}-${SHADES[i < 0 ? SHADES.length - 1 : i]})`; };
        root.push([`--ts-color-${fam}-border`, paso('light'), paso('dark')]);
    }

    // Literales del tema: se miden contra cada contenedor y se respetan si llegan; si no, se usa el del motor y se avisa. El aro de foco, además, en este
    // modo es opaco: uno traslúcido se reemplaza sin aviso (sobre una superficie gris llega menos que sobre la página).
    const literal = (clave: string, nombre: string, valor: string | undefined, target: 3 | 7, alt: [string, string], siempre: boolean, soloOpaco = false) => {
        if (valor === undefined) { if (siempre) root.push([nombre, alt[0], alt[1]]); return; }
        if (soloOpaco && traslucido(valor)) { root.push([nombre, alt[0], alt[1]]); return; }
        const falla = MODOS.flatMap((mode) => {
            const y = medir(valor, mode, colores, fijos, bgRgb(mode));
            if (y === undefined) return [];
            const ratio = Math.min(...conts[mode].map((c) => wcagRatio(y, c.y)));
            return ratio < target ? [{ mode, ratio }] : [];
        });
        if (!falla.length) return;
        root.push([nombre, alt[0], alt[1]]);
        for (const { mode, ratio } of falla) avisos.push({ code: 'more-contrast-override', params: { theme: tema, mode, key: clave, value: valor, ratio, target, used: mode === 'light' ? alt[0] : alt[1] } });
    };
    const FUERTE: [string, string] = [GRIS_FUERTE, GRIS_FUERTE];
    literal('focusRing', '--ts-focus-ring-color', def.focusRing, UMBRAL_NO_TEXTO, FUERTE, true, true);
    const conNeutros = !e.soloTema || !!ov.neutral;
    for (const k of ['heading', 'copy', 'subtle', 'label', 'btn'] as const) {
        literal(`semantic.${k}`, `--ts-color-${k}`, ov.semantic?.[k], UMBRAL_MAS, k === 'subtle' ? sutil : FUERTE, k === 'subtle' && conNeutros);
    }
    if (conNeutros) root.push(['--ts-color-placeholder', placeholder[0], placeholder[1]]);

    // Avisos: los pares del sólido de cada familia (lo que usan botones, badges y controles) que quedan bajo 7:1.
    const pasos = { ...masS.pasos, ...masPrim.pasos };
    const normalDe = (f: string, modo: Mode): Scale => (normal.srgb.escalas[f] ?? normal.prim.escalas[f])[modo];
    for (const mode of MODOS) {
        const pares: ParMedido[] = [];
        for (const [fam, p] of Object.entries(pasos)) {
            if (fitMas?.[fam] === 'keep') continue;
            (['solid', 'solid-hover', 'solid-active'] as const).forEach((k, i) => {
                const token = `--color-${fam}-${k}-contrast`;
                const ratio = escalasMas[fam][mode].steps[p[mode].mas[i]].contrastRatio;
                if (ratio < UMBRAL_MAS && !pares.some((x) => x.token === token)) pares.push({ token, ratio, normal: normalDe(fam, mode).steps[p[mode].normal[i]].contrastRatio });
            });
        }
        if (pares.length) avisos.push({ code: 'more-contrast-low', params: { theme: tema, mode, adjust, pairs: pares.slice(0, 3), total: pares.length } });
    }
    for (const [fam, p] of Object.entries(pasos)) {
        if (def.seedFit?.[fam] !== 'keep' || fitMas?.[fam] !== undefined) continue;
        for (const mode of MODOS) {
            const nueva = escalasMas[fam][mode], vieja = normalDe(fam, mode);
            const solido = p[mode].mas[0] !== p[mode].normal[0] ? nueva.steps[p[mode].mas[0]] : undefined;
            const semilla = adjust === 'scales' && nueva.steps[vieja.seedStep].css !== vieja.steps[vieja.seedStep].css ? nueva.steps[vieja.seedStep] : undefined;
            const movido = solido ?? semilla;
            if (!movido) continue;
            avisos.push({
                code: 'more-contrast-seed-moved',
                params: { theme: tema, color: fam, seed: fam === 'primary' ? primaria! : seeds[fam], mode, adjust, moved: movido.css, text: vieja.steps[p[mode].normal[0]].contrastRatio, textMore: nueva.steps[p[mode].mas[0]].contrastRatio },
            });
        }
    }
    return { root, p3, avisos };
}
