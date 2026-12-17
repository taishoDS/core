// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { ThemeDef } from './theme-def';

export const SPOTLIGHT_POR_DEFECTO = { light: 'var(--color-grayAlpha-100)', dark: 'var(--color-grayAlpha-200)' };

export function spotlightDeTema(spotlight: ThemeDef['spotlight']): { light: string; dark: string } {
    return { light: spotlight?.light ?? SPOTLIGHT_POR_DEFECTO.light, dark: spotlight?.dark ?? SPOTLIGHT_POR_DEFECTO.dark };
}

export function luzOscuro(light: string, dark: string): string {
    return light === dark ? light : `light-dark(${light}, ${dark})`;
}

/** Cuánto sube la luminosidad (OKLCH) de la superficie del material en oscuro por encima del `background-100` del tema. */
const SUBE_MATERIAL_OSCURO = 0.03;

/**
 * Respaldo de los materiales cuando el tema no fija `--ts-material-*`: en claro, lo de siempre (`background-100` y `grayAlpha-200`);
 * en oscuro, una superficie 0,03 más clara que el `background-100` oscuro del tema (conserva croma y tono) y el anillo en `grayAlpha-300`.
 * Si ese `background-100` no es un `oklch(l c h)` plano, la superficie oscura se mezcla con un 3,4 % de blanco.
 */
export function materialDeRespaldo(fondo100Oscuro?: string): [string, string][] {
    const m = fondo100Oscuro && /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/.exec(fondo100Oscuro.trim());
    const num = (n: number) => String(Math.round(n * 10000) / 10000);
    const oscura = m
        ? `oklch(${num(Math.min(1, Number(m[1]) + SUBE_MATERIAL_OSCURO))} ${m[2]} ${m[3]})`
        : 'color-mix(in oklab, var(--color-background-100), var(--color-white) 3.4%)';
    return [
        ['--ts-base-material-bg', luzOscuro('var(--color-background-100)', oscura)],
        ['--ts-base-material-border', luzOscuro('var(--color-grayAlpha-200)', 'var(--color-grayAlpha-300)')],
    ];
}

export function opcionesDeTema(def: Pick<ThemeDef, 'focusRing' | 'spotlight' | 'contrastThreshold'>): [string, string][] {
    const out: [string, string][] = [];
    if (def.contrastThreshold) out.push(['--ts-contrast-threshold', def.contrastThreshold]);
    out.push(['--ts-focus-ring-color', def.focusRing ?? 'var(--color-brand-solid)']);
    if (def.spotlight) {
        const s = spotlightDeTema(def.spotlight);
        out.push(['--ts-spotlight-color', luzOscuro(s.light, s.dark)]);
    }
    return out;
}
