// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { conRespaldo } from './emit-fonts';
import { enPx } from './emit-reset';
import {
    densityTokens, densitySpacingCompact, defaultScales, type Scales,
    loopDurations, reducedMotionDuration, iterations, reducedMotionIterations, zIndex, contrastThreshold,
} from '../config/scales';
import { diferenciasP3, esSemillaBlanca, mismaSemilla, parseSeed, paletasDePrimario, paletasDeSemillas, semillaPrimaria, SHADES, UMBRAL_AA } from '../lib/theme/palette';
import type { EscalasDeSemillas } from '../lib/theme/palette';
import { contenedores, contrasteDelPaso, UMBRAL_INDICADOR } from '../lib/theme/palette-contrato';
import { avisosDePares } from '../lib/theme/pares-fijados';
import { semanticosDeFabrica } from '../lib/theme/semanticos';
import { effectiveNeutrals, fixedColors } from '../lib/theme/neutrals';
import { luzOscuro, materialDeRespaldo, spotlightDeTema } from '../lib/theme/opciones';
import { interlineadoRtl, reglaRtl, trackingRtl } from '../lib/theme/typography-scale';
import { anchosDeFocoEnCero } from '../lib/theme/aviso-borde';
import { radiosSquircle } from '../lib/theme/radius-scale';
import type { ThemeEntry, ThemeDef } from '../config/taisho.types';
import type { WarningData } from './avisos-tipos';
import { tokensDeExtensiones } from './registro';
import { comodo } from './valor-token';
import type { ValorToken } from '../lib/theme/theme-def';
import type { TaishoExtensions } from './extension';
import { MEDIA_OSCURO, RAIZ_POR_SISTEMA, type DarkMode } from '../lib/theme/modo-oscuro';
import { bloqueSinLightDark } from '../lib/theme/sin-light-dark';
import { masContraste, type MasResuelto } from '../lib/theme/mas-contraste';
import { MEDIA_MAS, type ContrastMode } from '../lib/theme/modo-contraste';
import { haloSinLightDark } from './foco';
import { DEFAULT_STATES } from './vocabulary';

export interface MaterialVars { bg?: string; border?: string; shadowRgb?: string; }
/**
 * Un color con su valor en light y (opcional) su valor en dark. `p3`: el par para pantallas Display-P3,
 * SÓLO si difiere del sRGB (donde sRGB recorta la croma); sin `p3`, el valor sRGB vale para las dos gamas.
 */
export interface ResolvedColor { light: string; dark?: string; p3?: { light: string; dark: string }; }
/** Estado de status (success/warning/…): alias a la paleta `--color-{name}-*`. */
export interface ResolvedStateStatus { kind: 'status'; }
/** Estado propio: alias de su escala, como los de fábrica (sin los tokens `-text`). */
export interface ResolvedStateCustom { kind: 'custom'; }
export type ResolvedState = ResolvedStateStatus | ResolvedStateCustom;

export interface ResolvedThemeTokens {
    sizing: Record<string, number>;
    fontSizes: Record<string, number | string>;
    lineHeights: Record<string, string>;
    letterSpacing: Record<string, string>;
    fontWeights: Record<string, string>;
    /** Declaraciones de la regla de los idiomas RTL que el tema cambia (interlineado y tracking); `undefined` = el reset ya las tiene. */
    rtl?: string[];
    fonts: Record<string, string>;
    /** paleta → shade → { light, dark? }. Orden: neutros, colores del tema, estados. */
    colors: Record<string, Record<string, ResolvedColor>>;
    /** Blanco y negro fijos: el mismo valor en claro y en oscuro, sin tinte ni P3. */
    fixed: Record<'white' | 'black', string>;
    semantic: Record<string, string>;
    /** Orden = orden de `effectiveStates`. */
    states: Record<string, ResolvedState>;
    gaps: Record<string, string>;
    spaces: Record<string, string>;
    radius: Record<string, string>;
    /** Forma de las esquinas del tema: con `squircle` se emite el bloque `@supports (corner-shape: squircle)` con la escala de radios subida un paso. */
    cornerShape: 'round' | 'squircle';
    /** Forma de los controles: con `pill` se emiten `--ts-control-radius` y `--ts-control-corner-shape`; con `scale` no se emite nada. */
    controlShape: 'scale' | 'pill';
    borderWidths: Record<string, string>;
    blurs: Record<string, string>;
    gridCols: Record<string, string>;
    zIndex: Record<string, string>;
    opacities: Record<string, string>;
    screens: Record<string, string>;
    /**
     * Tokens de los componentes del Core y de las extensiones, por slug: `--ts-<prefix>-<clave>`. Vacío sin ninguno.
     * `emitidos`: las claves que se emiten (las del Core, sólo las que el tema cambia o que distinguen densidad); sin él, todas.
     */
    components: Record<string, { prefix: string; tokens: Record<string, ValorToken>; emitidos?: string[] }>;
    contrastThreshold: string;
    /** Color del aro de foco del tema; `undefined` = no se emite y cada aro usa su color por defecto. */
    focusRing?: string;
    shadows: Record<string, string>;
    /** Motion: `durations` (transiciones, se anulan con reduced-motion), `loops` (duraciones de las infinitas), `iterations` (repeticiones de los bucles ambientales, se anulan con reduced-motion) y curvas. */
    motion: { durations: Record<string, string>; loops: Record<string, string>; iterations: Record<string, string>; easings: Record<string, string> };
    densityComfortable: Record<string, Record<string, number>>;
    densityCompact: Record<string, Record<string, number>>;
    /** Gaps del modo compact (los de fábrica y lo que el tema cambia). */
    densitySpacingCompact: Record<string, string>;
    /** Spaces del modo compact. */
    densitySpacesCompact: Record<string, string>;
    /** Sólo lo que el tema cambia de la densidad, por modo: alimenta `var(--ts-density-<modo>-<familia>-<talle>)` del override local. `undefined` sin densidad en el tema. */
    densityOverrides?: { comfortable: Record<string, Record<string, number>>; compact: Record<string, Record<string, number>> };
    material: { light?: MaterialVars; dark?: MaterialVars };
    spotlight: { light: string; dark: string };
    /** Colores entre dos pasos de la escala que el motor adaptó o dejó exactos sin que el tema lo pidiera: avisos `seed-low-contrast` y `seed-exact`. */
    warnings: WarningData[];
    /** Lo que cambia en el modo de más contraste (`prefers-contrast: more`); `undefined` con `contrastMode: 'off'`. */
    mas?: Pick<MasResuelto, 'root' | 'p3'>;
}

function tipografiaRtlDeTema(ov: Partial<ThemeDef>, letterSpacingEfectivo: Record<string, string>, sizing: Record<string, number>): string[] | undefined {
    const decls = [
        ...(ov.letterSpacing?.normal === undefined ? [] : trackingRtl(letterSpacingEfectivo)),
        ...interlineadoRtl(ov.lineHeights ?? {}, (v) => enPx(v, sizing)),
    ];
    return decls.length ? decls : undefined;
}

const tallesDeTema = (modo: Record<string, unknown> | undefined, familia: string): Record<string, number> =>
    (familia === 'spacing' ? {} : (modo?.[familia] as Record<string, number> | undefined)) ?? {};

function densidadDeTema(density: ThemeDef['density']): ResolvedThemeTokens['densityOverrides'] {
    const out = { comfortable: {} as Record<string, Record<string, number>>, compact: {} as Record<string, Record<string, number>> };
    for (const modo of ['comfortable', 'compact'] as const) {
        for (const familia of Object.keys(densityTokens)) {
            const talles = tallesDeTema(density?.[modo], familia);
            if (Object.keys(talles).length) out[modo][familia] = talles;
        }
    }
    return Object.keys(out.comfortable).length || Object.keys(out.compact).length ? out : undefined;
}

function avisosDeSemillas(tema: string, escalas: EscalasDeSemillas, semillas: Record<string, string>, eff: Parameters<typeof contenedores>[1]): WarningData[] {
    const avisos: WarningData[] = [];
    for (const [familia, { light, dark }] of Object.entries(escalas)) {
        // Un estado con el valor de fábrica no es una semilla del usuario (`taisho init` lo escribe en su config): no avisa.
        if (mismaSemilla(semillas[familia], DEFAULT_STATES[familia])) continue;
        if (esSemillaBlanca(semillas[familia])) avisos.push({ code: 'seed-white', params: { theme: tema, color: familia, seed: semillas[familia] } });
        for (const [modo, escala] of [['light', light], ['dark', dark]] as const) {
            const fit = escala.fit;
            // `seedFit: 'keep'` pedido por el tema: el color exacto queda fuera de la garantía si no llega al par 1 (4,5:1 con su texto) o, de 600 en
            // adelante (indicador), a 3:1 contra cada contenedor.
            if (fit?.chosen && fit.resolved === 'keep') {
                const bg = contrasteDelPaso(escala.steps[escala.seedStep], contenedores(modo, eff));
                if (fit.text < UMBRAL_AA || (escala.seedStep >= SHADES.indexOf('600') && bg < UMBRAL_INDICADOR)) {
                    avisos.push({ code: 'seed-keep-low-contrast', params: { theme: tema, color: familia, seed: semillas[familia], mode: modo, text: fit.text, bg } });
                }
                continue;
            }
            if (!fit || fit.chosen) continue;
            const base = { theme: tema, color: familia, seed: semillas[familia], mode: modo, step: SHADES[fit.step], text: fit.text, bg: fit.bg, textShifted: fit.textShifted, bgShifted: fit.bgShifted };
            avisos.push(fit.resolved === 'shift'
                ? { code: 'seed-low-contrast', params: { ...base, deltaL: fit.deltaL } }
                : { code: 'seed-exact', params: base });
        }
    }
    return avisos;
}

export const UMBRAL_MARCA_ESTADO = 0.05;

const aOklab = (semilla: string): [number, number, number] => {
    const { l, c, h } = parseSeed(semilla);
    const rad = (h * Math.PI) / 180;
    return [l, c * Math.cos(rad), c * Math.sin(rad)];
};

export function distanciaOklab(a: string, b: string): number {
    const [l1, a1, b1] = aOklab(a), [l2, a2, b2] = aOklab(b);
    return Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export function avisosMarcaVsEstado(entry: ThemeEntry, defaultStates: Record<string, string>): WarningData[] {
    const marca = semillaPrimaria(entry.def) ?? entry.def.colors.brand;
    const estados = { ...defaultStates, ...(entry.def.locked ? {} : entry.def.states ?? {}) };
    const avisos: WarningData[] = [];
    for (const [estado, hex] of Object.entries(estados)) {
        const d = distanciaOklab(marca, hex);
        if (d >= UMBRAL_MARCA_ESTADO) continue;
        avisos.push({ code: 'brand-like-status', params: { theme: entry.name, brand: marca, status: estado, seed: hex, distance: d, threshold: UMBRAL_MARCA_ESTADO } });
    }
    return avisos;
}

/**
 * Resuelve un tema a datos puros (sin CSS). Reutiliza el motor de theming
 * (createPaletteFromHex, effectiveNeutrals, getContrastColor). No emite strings.
 */
export function resolveThemeTokens(
    entry: ThemeEntry,
    userFonts: Record<string, string>,
    defaultStates: Record<string, string>,
    scales: Scales = defaultScales,
    extensiones: TaishoExtensions = {},
    contrastMode: ContrastMode = 'media',
): ResolvedThemeTokens {
    const ov: Partial<ThemeDef> = entry.def.locked ? {} : entry.def;

    const componentes = tokensDeExtensiones(extensiones);
    const STATUS = Object.keys(defaultStates);
    const effectiveStates = { ...defaultStates, ...(ov.states ?? {}) };

    const eff = effectiveNeutrals(ov.neutral);
    const effP3 = effectiveNeutrals(ov.neutral, 'p3');
    const seeds = { ...entry.def.colors, ...effectiveStates };
    const fit = entry.def.seedFit;
    const srgb = paletasDeSemillas(seeds, eff, 'srgb', { fit });
    const p3 = paletasDeSemillas(seeds, effP3, 'p3', { fit, segun: srgb.escalas });
    const semillaDelPrimario = semillaPrimaria(entry.def);
    const prim = paletasDePrimario(semillaDelPrimario, eff, 'srgb', { fit });
    const primP3 = paletasDePrimario(semillaDelPrimario, effP3, 'p3', { fit, segun: prim.escalas });
    const lightColors: Record<string, Record<string, string>> = { ...eff.light, ...srgb.light, ...prim.light };
    const darkColors: Record<string, Record<string, string>> = { ...eff.dark, ...srgb.dark, ...prim.dark };
    const dif = diferenciasP3(
        { light: lightColors, dark: darkColors },
        { light: { ...effP3.light, ...p3.light, ...primP3.light }, dark: { ...effP3.dark, ...p3.dark, ...primP3.dark } },
    );

    const colors: Record<string, Record<string, ResolvedColor>> = {};
    for (const [pName, p] of Object.entries(lightColors)) {
        colors[pName] = {};
        for (const [shade, color] of Object.entries(p)) {
            const darkColor = darkColors[pName]?.[shade];
            const c: ResolvedColor = darkColor !== undefined ? { light: color, dark: darkColor } : { light: color };
            const d = dif[pName]?.[shade];
            if (d) c.p3 = d;
            colors[pName][shade] = c;
        }
    }

    const states: Record<string, ResolvedState> = {};
    for (const name of Object.keys(effectiveStates)) {
        states[name] = STATUS.includes(name) ? { kind: 'status' } : { kind: 'custom' };
    }

    const mas = contrastMode === 'off' ? undefined : masContraste({
        tema: entry.name, def: entry.def, ov, eff, effP3,
        seeds: seeds, primaria: semillaDelPrimario,
        normal: { srgb, prim, p3, primP3 },
        estados: Object.keys(effectiveStates).map((nombre) => ({ nombre, custom: !STATUS.includes(nombre) })),
        soloTema: false,
    });

    return {
        sizing: scales.sizing,
        fontSizes: { ...scales.fontSizes, ...(ov.fontSizes ?? {}) },
        lineHeights: { ...scales.lineHeights, ...(ov.lineHeights ?? {}) },
        letterSpacing: { ...scales.letterSpacing, ...(ov.letterSpacing ?? {}) },
        fontWeights: { ...scales.fontWeights, ...(ov.fontWeights ?? {}) },
        rtl: tipografiaRtlDeTema(ov, { ...scales.letterSpacing, ...(ov.letterSpacing ?? {}) }, scales.sizing),
        fonts: { ...userFonts, ...(ov.fonts ?? {}) },
        colors,
        fixed: { ...fixedColors, ...(ov.neutral?.fixed ?? {}) },
        semantic: { ...semanticosDeFabrica(eff, effP3), ...(ov.semantic ?? {}) },
        states,
        gaps:    { ...scales.gaps, ...(ov.spacing?.gaps ?? {}) },
        spaces:  { ...scales.spaces, ...(ov.spacing?.spaces ?? {}) },
        radius:  { ...scales.radius, ...(ov.radius ?? {}) },
        cornerShape: ov.cornerShape ?? 'round',
        controlShape: ov.controlShape ?? 'scale',
        borderWidths: { ...scales.borderWidths, ...(ov.borderWidths ?? {}) },
        blurs: { ...scales.blurs, ...(ov.blurs ?? {}) },
        gridCols: { ...scales.gridCols, ...(ov.gridCols ?? {}) },
        zIndex: { ...zIndex, ...(ov.zIndex ?? {}) },
        opacities: { ...scales.opacities, ...(ov.opacities ?? {}) },
        screens: { ...scales.screens, ...(ov.screens ?? {}) },
        components: Object.fromEntries(componentes.map(({ slug, prefijo, tokens, delCore }) => {
            const cambios = ov.components?.[slug] ?? {};
            // Un texto sobre un token que distingue densidad vale para las dos.
            const efectivos = Object.fromEntries(Object.entries(tokens).map(([k, v]) => [k, cambios[k] === undefined ? v : typeof v !== 'string' && typeof cambios[k] === 'string' ? { comfortable: cambios[k] as string, compact: cambios[k] as string } : cambios[k]]));
            const emitidos = delCore ? Object.keys(efectivos).filter((k) => k in cambios || typeof efectivos[k] !== 'string') : undefined;
            return [slug, { prefix: prefijo, tokens: efectivos, ...(emitidos && { emitidos }) }];
        })),
        contrastThreshold: ov.contrastThreshold ?? contrastThreshold,
        focusRing: entry.def.focusRing,
        shadows: { ...scales.shadows, ...(ov.shadows ?? {}) },
        motion: {
            durations: { ...scales.durations, ...(ov.motion?.durations ?? {}) },
            loops: { ...loopDurations, ...(ov.motion?.loops ?? {}) },
            iterations: { ...iterations, ...(ov.motion?.iterations ?? {}) },
            easings: { ...scales.easings, ...(ov.motion?.easings ?? {}) },
        },
        densityComfortable: Object.fromEntries(
            Object.entries(densityTokens).map(([family, { comfortable }]) => [family, { ...comfortable, ...tallesDeTema(ov.density?.comfortable, family) }]),
        ),
        densityCompact: Object.fromEntries(
            Object.entries(densityTokens).map(([family, { compact }]) => [family, { ...compact, ...tallesDeTema(ov.density?.compact, family) }]),
        ),
        densitySpacingCompact: { ...densitySpacingCompact, ...(ov.density?.compact?.spacing?.gaps ?? {}) },
        densitySpacesCompact: { ...densitySpacingCompact, ...(ov.density?.compact?.spacing?.spaces ?? {}) },
        densityOverrides: densidadDeTema(ov.density),
        material: { light: ov.material?.light, dark: ov.material?.dark },
        spotlight: spotlightDeTema(ov.spotlight),
        warnings: [
            ...avisosDeSemillas(entry.name, { ...srgb.escalas, ...prim.escalas }, semillaDelPrimario === undefined ? seeds : { ...seeds, primary: semillaDelPrimario }, eff),
            ...avisosDePares({
                tema: entry.name, def: entry.def, ov, eff, colores: { light: lightColors, dark: darkColors }, semantic: { ...semanticosDeFabrica(eff, effP3), ...(ov.semantic ?? {}) },
                componentes: componentes.filter((c) => c.pares.length).map((c) => ({
                    slug: c.slug, raiz: c.prefijo, pares: c.pares,
                    tokens: Object.fromEntries(Object.entries(c.tokens).map(([k, v]) => [k, comodo(ov.components?.[c.slug]?.[k] ?? v)])),
                    cambiados: Object.keys(ov.components?.[c.slug] ?? {}),
                })),
            })
                .map((params): WarningData => ({ code: 'contrast-pair-override', params })),
            ...anchosDeFocoEnCero(ov.borderWidths).map(([name, value]): WarningData => ({ code: 'border-width-zero', params: { theme: entry.name, name, value } })),
            ...(mas?.avisos ?? []),
        ],
        ...(mas ? { mas: { root: mas.root, p3: mas.p3 } } : {}),
    };
}

function varsDeMaterial(m?: MaterialVars): string {
    let s = '';
    if (m?.bg) s += `  --ts-material-bg: ${m.bg};\n`;
    if (m?.border) s += `  --ts-material-border: ${m.border};\n`;
    if (m?.shadowRgb) s += `  --ts-material-shadow-rgb: ${m.shadowRgb};\n`;
    return s;
}

/**
 * Serializa el modelo resuelto a un tokens/{tema}.css self-contained. La clase de contexto de densidad sale como
 * `:where(.ts).compact`.
 */
export function buildTokensCSS(model: ResolvedThemeTokens, darkMode: DarkMode = 'class'): string {
    const t = model;

    const ld = luzOscuro;
    const matVars = varsDeMaterial;

    let css = '/* Archivo auto-generado: TOKENS */\n\n:root {\n';
    for (const [k, v] of Object.entries(t.sizing)) css += `  --ts-sizing-${k}: ${v}px;\n`;
    for (const [k, v] of Object.entries(t.fontSizes)) css += `  --ts-fontsize-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.lineHeights)) css += `  --ts-lh-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.letterSpacing)) css += `  --ts-ls-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.fontWeights)) css += `  --ts-fw-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.fonts)) css += `  --font-${k}: ${conRespaldo(v)};\n`;
    for (const [pName, p] of Object.entries(t.colors)) {
        for (const [shade, { light, dark }] of Object.entries(p)) {
            css += `  --color-${pName}-${shade}: ${dark !== undefined ? ld(light, dark) : light};\n`;
        }
    }
    for (const [k, v] of Object.entries(t.fixed)) css += `  --color-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.semantic)) css += `  --ts-color-${k}: ${v};\n`;
    for (const [name, state] of Object.entries(t.states)) {
        css += `  --ts-color-${name}: var(--color-${name}-600);\n`;
        css += `  --ts-color-${name}-bg: var(--color-${name}-100);\n`;
        css += `  --ts-color-${name}-border: var(--color-${name}-200);\n`;
        css += `  --ts-color-${name}-contrast: var(--color-${name}-600-contrast);\n`;
        if (state.kind === 'status') css += `  --ts-color-${name}-text: var(--color-${name}-700);\n`;
    }
    for (const [k, v] of Object.entries(t.gaps)) css += `  --ts-gap-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.spaces)) css += `  --ts-space-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.radius)) css += `  --ts-radius-${k}: ${v};\n`;
    css += `  --ts-corner-shape: round;\n`;
    if (t.controlShape === 'pill') css += `  --ts-control-radius: var(--ts-radius-full);\n  --ts-control-corner-shape: round;\n`;
    for (const [k, v] of Object.entries(t.borderWidths)) css += `  --ts-border-width-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.blurs)) css += `  --ts-blur-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.gridCols)) css += `  --ts-grid-cols-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.zIndex)) css += `  --ts-z-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.opacities)) css += `  --ts-opacity-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.screens)) css += `  --ts-screen-${k}: ${v};\n`;
    for (const { prefix, tokens, emitidos } of Object.values(t.components)) {
        for (const [k, v] of Object.entries(tokens)) if (!emitidos || emitidos.includes(k)) css += `  --ts-${prefix}-${k}: ${comodo(v)};\n`;
    }
    css += `  --ts-contrast-threshold: ${t.contrastThreshold};\n`;
    css += `  --ts-focus-ring-color: ${t.focusRing ?? 'var(--color-brand-solid)'};\n`;
    for (const [k, v] of Object.entries(t.shadows)) css += `  --ts-shadow-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.motion.durations)) css += `  --ts-duration-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.motion.loops)) css += `  --ts-duration-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.motion.iterations)) css += `  --ts-iterations-${k}: ${v};\n`;
    for (const [k, v] of Object.entries(t.motion.easings)) css += `  --ts-ease-${k}: ${v};\n`;
    for (const [family, sizes] of Object.entries(t.densityComfortable)) {
        for (const [size, px] of Object.entries(sizes)) css += `  --ts-${family}-${size}: ${px}px;\n`;
    }
    for (const modo of ['comfortable', 'compact'] as const) {
        for (const [family, sizes] of Object.entries(t.densityOverrides?.[modo] ?? {})) {
            for (const [size, px] of Object.entries(sizes)) css += `  --ts-density-${modo}-${family}-${size}: ${px}px;\n`;
        }
    }
    css += matVars(t.material.light);
    css += `  --ts-spotlight-color: ${ld(t.spotlight.light, t.spotlight.dark)};\n`;
    for (const [k, v] of materialDeRespaldo(t.colors.background?.['100']?.dark)) css += `  ${k}: ${v};\n`;
    const cuerpoRaiz = css.slice(css.indexOf(':root {\n') + ':root {\n'.length);
    const darkMat = matVars(t.material.dark);
    if (darkMat) css += `}\n\n.dark {\n${darkMat}`;
    if (darkMat && darkMode === 'media') css += `}\n\n@media ${MEDIA_OSCURO} {\n  ${RAIZ_POR_SISTEMA} {\n${darkMat}  }\n`;
    css += '}\n\n:where(.ts).compact {\n';
    for (const [family, sizes] of Object.entries(t.densityCompact)) {
        for (const [size, px] of Object.entries(sizes)) css += `  --ts-${family}-${size}: ${px}px;\n`;
    }
    for (const [k, v] of Object.entries(t.densitySpacingCompact)) {
        css += `  --ts-gap-${k}: ${v};\n`;
        css += `  --ts-space-${k}: ${t.densitySpacesCompact[k]};\n`;
    }
    for (const { prefix, tokens, emitidos } of Object.values(t.components)) {
        for (const [k, v] of Object.entries(tokens)) if (typeof v !== 'string' && (!emitidos || emitidos.includes(k))) css += `  --ts-${prefix}-${k}: ${v.compact};\n`;
    }
    css += '}\n';
    if (t.cornerShape === 'squircle') {
        css += '\n@supports (corner-shape: squircle) {\n  :root {\n    --ts-corner-shape: squircle;\n';
        for (const [k, v] of Object.entries(radiosSquircle(t.radius))) css += `    --ts-radius-${k}: ${v};\n`;
        css += '  }\n}\n';
    }
    if (t.rtl) css += `\n${reglaRtl(t.rtl)}\n`;
    css += '\n@media (prefers-reduced-motion: reduce) {\n  :root {\n';
    for (const k of Object.keys(t.motion.durations)) css += `    --ts-duration-${k}: ${reducedMotionDuration};\n`;
    for (const k of Object.keys(t.motion.iterations)) css += `    --ts-iterations-${k}: ${reducedMotionIterations};\n`;
    css += '  }\n}\n';
    let p3 = '';
    for (const [pName, p] of Object.entries(t.colors)) {
        for (const [shade, { p3: v }] of Object.entries(p)) if (v) p3 += `    --color-${pName}-${shade}: ${ld(v.light, v.dark)};\n`;
    }
    if (p3) css += `\n@media (color-gamut: p3) {\n  :root {\n${p3}  }\n}\n`;
    let cuerpoMas = '';
    if (t.mas?.root.length) {
        for (const [k, l, d] of t.mas.root) cuerpoMas += `    ${k}: ${ld(l, d)};\n`;
        css += `\n@media ${MEDIA_MAS} {\n  :root {\n${cuerpoMas}  }\n}\n`;
    }
    if (t.mas?.p3.length) {
        css += `\n@media ${MEDIA_MAS} and (color-gamut: p3) {\n  :root {\n`;
        for (const [k, l, d] of t.mas.p3) css += `    ${k}: ${ld(l, d)};\n`;
        css += '  }\n}\n';
    }
    css += bloqueSinLightDark(cuerpoRaiz, darkMode, haloSinLightDark(darkMode), cuerpoMas);
    return css;
}

export function materialDeSecciones(model: ResolvedThemeTokens): string {
    const bloque = (selector: string, m?: MaterialVars) => {
        const vars = varsDeMaterial(m);
        return vars ? `\n${selector} {\n${vars}}\n` : '';
    };
    return bloque('.scheme-dark', model.material.dark) + bloque('.scheme-light', model.material.light);
}

export const usaSecciones = (css: string) => css.includes('scheme-dark') || css.includes('scheme-light');
