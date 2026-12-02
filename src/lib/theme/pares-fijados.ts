// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Salidas explícitas del contrato de contraste (el contrato de contraste, salidas explícitas): lo que el consumidor fija a mano en el tema
 * (`semantic.*`, `neutral.light`/`dark`, `material.*.bg`/`border`, `focusRing`) se respeta en el modo normal, pero se mide, y el
 * par que no llega avisa (`contrast-pair-override`, cuenta para `--strict`). Lo que no se reduce a un color opaco (`color-mix`, `var()` de otra
 * variable) no se puede medir y no avisa.
 */
import { luminanceOklch, wcagRatio } from './color-math';
import { contornoDeCampo } from './contornos';
import { medir } from './mas-contraste';
import type { Colores, Rgb } from './mas-contraste';
import type { NeutralMap } from './neutrals';
import { oklchToRgb, parseSeed } from './palette';
import type { Oklch } from './palette';
import { brazoDeModo } from './sin-light-dark';
import type { Mode } from './palette';
import type { ThemeDef } from './theme-def';

/** Un par de color que declara un componente: las claves de sus tokens (`fg` sobre `bg`) y el mínimo que se promete. */
export interface ParDeComponente { fg: string; bg: string; target: 3 | 4.5 }

/** Un componente con pares: su primera raíz, el valor efectivo de cada token (el cómodo) y las claves que el tema cambió. */
export interface ComponenteConPares { slug: string; raiz: string; tokens: Record<string, string>; pares: readonly ParDeComponente[]; cambiados: readonly string[] }

/** Los argumentos de primer nivel de `nombre(…)` (respeta los paréntesis anidados), o `null` si `valor` no es esa función. */
function argumentos(valor: string, nombre: string): string[] | null {
    const v = valor.trim();
    if (!v.startsWith(`${nombre}(`) || !v.endsWith(')')) return null;
    const out: string[] = [];
    let prof = 0, desde = nombre.length + 1;
    for (let i = desde; i < v.length - 1; i++) {
        if (v[i] === '(') prof++;
        else if (v[i] === ')') prof--;
        else if (v[i] === ',' && prof === 0) { out.push(v.slice(desde, i).trim()); desde = i + 1; }
    }
    out.push(v.slice(desde, -1).trim());
    return out;
}

/**
 * Un color de un token de componente reducido a oklch, si se puede: `var(--x)` y `var(--x, respaldo)` (de las variables del tema, la
 * paleta o el respaldo), `light-dark()` según el modo y `color-mix(in oklab, A p%, B)`, la mezcla con que un componente deriva un
 * estado de sus tokens (el hover de la opción presionada de ToggleGroup). Lo que no se reduce, `undefined`: no se mide.
 */
export function oklchDeToken(valor: string, modo: Mode, vars: Record<string, string>, colores: Colores, prof = 0): Oklch | undefined {
    if (prof > 8) return undefined;
    let v = valor.trim();
    if (v.includes('light-dark(')) v = brazoDeModo(v, modo === 'light' ? 0 : 1).trim();
    const ref = argumentos(v, 'var');
    if (ref) {
        const [nombre, respaldo] = [ref[0], ref.slice(1).join(',')];
        if (vars[nombre] !== undefined) return oklchDeToken(vars[nombre], modo, vars, colores, prof + 1);
        const paleta = /^--color-([A-Za-z]+)-(.+)$/.exec(nombre);
        const dePaleta = paleta ? colores[modo][paleta[1]]?.[paleta[2]] : undefined;
        if (dePaleta !== undefined) return oklchDeToken(dePaleta, modo, vars, colores, prof + 1);
        return respaldo ? oklchDeToken(respaldo, modo, vars, colores, prof + 1) : undefined;
    }
    const mezcla = argumentos(v, 'color-mix');
    if (mezcla) {
        if (mezcla.length !== 3 || mezcla[0] !== 'in oklab') return undefined;
        const parte = (t: string) => { const m = /^(.*?)(?:\s+([\d.]+)%)?$/.exec(t)!; return { color: m[1], peso: m[2] === undefined ? undefined : parseFloat(m[2]) / 100 }; };
        const [a, b] = [parte(mezcla[1]), parte(mezcla[2])];
        const pa = a.peso ?? (b.peso === undefined ? 0.5 : 1 - b.peso);
        const [ca, cb] = [oklchDeToken(a.color, modo, vars, colores, prof + 1), oklchDeToken(b.color, modo, vars, colores, prof + 1)];
        if (!ca || !cb) return undefined;
        const lab = (c: Oklch) => [c.l, c.c * Math.cos((c.h * Math.PI) / 180), c.c * Math.sin((c.h * Math.PI) / 180)];
        const [x, y] = [lab(ca), lab(cb)];
        const [l, aa, bb] = x.map((n, i) => n * pa + y[i] * (1 - pa));
        return { l, c: Math.hypot(aa, bb), h: ((Math.atan2(bb, aa) * 180) / Math.PI + 360) % 360 };
    }
    try { return parseSeed(v); } catch { return undefined; }
}

export interface ParamsParFijado { theme: string; mode: Mode; key: string; value: string; fg: string; bg: string; ratio: number; target: 3 | 4.5 }

const MODOS: Mode[] = ['light', 'dark'];
const TEXTOS = ['heading', 'copy', 'subtle', 'label', 'btn'] as const;
const CONTENEDORES = ['--color-background-100', '--color-background-200', '--color-gray-100'] as const;

export interface EntradaPares {
    tema: string;
    def: ThemeDef;
    /** El tema efectivo: sin sus overrides si es `locked`. */
    ov: Partial<ThemeDef>;
    eff: { light: NeutralMap; dark: NeutralMap };
    /** Las paletas del tema por modo (neutros efectivos y familias), para resolver los `var(--color-…)`. */
    colores: Colores;
    /** Los `--ts-color-<nombre>` sin estado, ya con lo que pisa el tema. */
    semantic: Record<string, string>;
    /** Los componentes (del Core o de una extensión) que declaran pares de color. */
    componentes?: readonly ComponenteConPares[];
}

const fondoRgb = (eff: EntradaPares['eff'], modo: Mode): Rgb => {
    try { const o = parseSeed(eff[modo].background['100']); return oklchToRgb(o.l, o.c, o.h); } catch { return modo === 'light' ? { r: 1, g: 1, b: 1 } : { r: 0.12, g: 0.12, b: 0.12 }; }
};

export function avisosDePares(e: EntradaPares): ParamsParFijado[] {
    const { tema, def, ov, eff, colores } = e;
    const fijos = ov.neutral?.fixed ?? {};
    const avisos: ParamsParFijado[] = [];

    /** Las variables `--ts-*` que entran en los pares, por modo: los semánticos del tema, el aro de foco y el material (el claro vale en oscuro si el oscuro no lo pisa). */
    const propias = (modo: Mode): Record<string, string> => {
        const out: Record<string, string> = Object.fromEntries(Object.entries(e.semantic).map(([k, v]) => [`--ts-color-${k}`, v]));
        if (def.focusRing !== undefined) out['--ts-focus-ring-color'] = def.focusRing;
        for (const c of e.componentes ?? []) for (const [k, v] of Object.entries(c.tokens)) out[`--ts-${c.raiz}-${k}`] = v;
        for (const clave of ['bg', 'border'] as const) {
            const v = ov.material?.[modo]?.[clave] ?? (modo === 'dark' ? ov.material?.light?.[clave] : undefined);
            if (v !== undefined) out[`--ts-material-${clave}`] = v;
        }
        return out;
    };
    /** Un color con alfa (el aro de foco, un material) se pinta sobre lo que tiene detrás: se mezcla sobre `fondo`. */
    const luminancia = (nombre: string, modo: Mode, vars: Record<string, string>, fondo: Rgb, prof = 0): number | undefined => {
        const valor = nombre.startsWith('--ts-') ? vars[nombre] : `var(${nombre})`;
        if (valor === undefined || prof > 6) return undefined;
        const ref = /^var\((--ts-[\w-]+)\)$/.exec(valor.trim());
        if (ref) return luminancia(ref[1], modo, vars, fondo, prof + 1);
        if (/color-mix\(|var\(--[\w-]+\s*,/.test(valor)) {
            const o = oklchDeToken(valor, modo, vars, colores);
            return o && luminanceOklch(o.l, o.c, o.h);
        }
        return medir(valor, modo, colores, fijos, fondo);
    };
    /** Lo que hay detrás de un par: el contenedor (`--color-<grupo>-<paso>`) contra el que se mide, o el fondo de la página. */
    const detras = (bg: string, modo: Mode): Rgb => {
        const m = /^--color-([A-Za-z]+)-(\d+)$/.exec(bg);
        try { const o = parseSeed(colores[modo][m![1]][m![2]]); return oklchToRgb(o.l, o.c, o.h); } catch { return fondoRgb(eff, modo); }
    };

    /** El peor `fg` sobre `bg` de cada modo: si no llega a `target`, un aviso con el valor que escribió el consumidor. */
    const medirPares = (key: string, value: string, modos: Mode[], fgs: string[], bgs: string[], target: 3 | 4.5) => {
        for (const mode of modos) {
            const vars = propias(mode);
            let peor: { fg: string; bg: string; ratio: number } | undefined;
            for (const fg of fgs) for (const bg of bgs) {
                const fondo = detras(bg, mode), yf = luminancia(fg, mode, vars, fondo), yb = luminancia(bg, mode, vars, fondo);
                if (yf === undefined || yb === undefined) continue;
                const ratio = wcagRatio(yf, yb);
                if (!peor || ratio < peor.ratio) peor = { fg, bg, ratio };
            }
            if (peor && peor.ratio < target) avisos.push({ theme: tema, mode, key, value, ...peor, target });
        }
    };

    const superficies = [...CONTENEDORES, '--ts-color-highlight', '--ts-color-highlight-strong'];
    const textos = TEXTOS.map((k) => `--ts-color-${k}`);

    for (const k of TEXTOS) {
        const valor = ov.semantic?.[k];
        if (valor !== undefined) medirPares(`semantic.${k}`, valor, MODOS, [`--ts-color-${k}`], superficies, 4.5);
    }

    for (const modo of MODOS) {
        const literal = ov.neutral?.[modo];
        if (!literal) continue;
        const valor = Object.entries(literal).flatMap(([grupo, pasos]) => Object.entries(pasos ?? {}).map(([paso, v]) => `${grupo}.${paso}: ${v}`)).join(', ');
        const antes = avisos.length;
        medirPares(`neutral.${modo}`, valor, [modo], textos, superficies, 4.5);
        const contorno = contornoDeCampo(eff)[modo === 'light' ? 'claro' : 'oscuro'];
        if (avisos.length === antes && !contorno.llega) {
            avisos.push({ theme: tema, mode: modo, key: `neutral.${modo}`, value: valor, fg: '--ts-color-field-border', bg: CONTENEDORES[2], ratio: contorno.ratio, target: 3 });
        }
    }

    for (const c of e.componentes ?? []) {
        // Un par también se mide si el tema cambió un token del que depende (`var(--ts-<raíz>-<clave>)` en su valor de fábrica).
        const depende = (k: string) => c.cambiados.some((x) => x === k || (c.tokens[k] ?? '').includes(`--ts-${c.raiz}-${x}`));
        const tocados = c.pares.filter((p) => depende(p.fg) || depende(p.bg));
        for (const p of tocados) {
            const usa = (k: string, x: string) => x === k || (c.tokens[k] ?? '').includes(`--ts-${c.raiz}-${x}`);
            const valor = c.cambiados.filter((x) => usa(p.fg, x) || usa(p.bg, x)).map((k) => `${k}: ${c.tokens[k]}`).join(', ');
            medirPares(`components.${c.slug}`, valor, MODOS, [`--ts-${c.raiz}-${p.fg}`], [`--ts-${c.raiz}-${p.bg}`], p.target);
        }
    }

    if (def.focusRing !== undefined) medirPares('focusRing', def.focusRing, MODOS, ['--ts-focus-ring-color'], [...CONTENEDORES], 3);

    for (const m of MODOS) {
        const mat = ov.material?.[m];
        // El material claro sigue valiendo en oscuro mientras el oscuro no lo pisa.
        const modos = (clave: 'bg' | 'border'): Mode[] => (m === 'light' && ov.material?.dark?.[clave] === undefined ? MODOS : [m]);
        if (mat?.border !== undefined) medirPares(`material.${m}.border`, mat.border, modos('border'), ['--ts-material-border'], [...CONTENEDORES], 3);
        if (mat?.bg !== undefined) medirPares(`material.${m}.bg`, mat.bg, modos('bg'), ['--ts-color-copy', '--ts-color-subtle'], ['--ts-material-bg'], 4.5);
    }
    return avisos;
}
