// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import type { ComponentManifest } from './emit-manifest';
import { erroresDeLectura, parsearExtension, type GrupoParseado } from './extension-parser';
import { ConfigError } from './errores-config';
import type { TaishoExtensions } from './extension';
import type { TipoToken, ValorToken } from '../lib/theme/theme-def';
import type { ParDeComponente } from '../lib/theme/pares-fijados';
import { COMPONENTES_DEL_CORE } from './tokens-core';
import manifiestoJSON from '../lib/css/manifiesto-componentes.json';

export const manifiestoDelCore = manifiestoJSON as ComponentManifest;

export interface CssDeExtensiones {
    components: string;
    utilities: string;
}

export function porPaquete(extensiones: TaishoExtensions): Array<[paquete: string, extension: TaishoExtensions[string]]> {
    return Object.entries(extensiones).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
}

function leida(e: TaishoExtensions[string], paquete: string): GrupoParseado[] {
    const grupos = parsearExtension(e, paquete);
    const errores = erroresDeLectura(grupos);
    if (errores.length) throw new ConfigError(errores);
    return grupos;
}

export function manifiestoDe(extensiones: TaishoExtensions = {}): ComponentManifest {
    const lista = porPaquete(extensiones);
    if (lista.length === 0) return manifiestoDelCore;
    const componentes: ComponentManifest['componentes'] = Object.assign(Object.create(null), manifiestoDelCore.componentes);
    for (const [paquete, e] of lista) {
        const grupos = leida(e, paquete);
        for (const [slug, c] of Object.entries(e.components ?? {})) {
            const bloques = [...new Set(grupos.filter((g) => g.slug === slug).flatMap((g) => g.parse.bloques.map((b) => b.name.slice(3))))];
            componentes[slug] = { gancho: null, bloques, runtime: c.roots.filter((r) => bloques.includes(r)) };
        }
    }
    return { componentes, sueltos: manifiestoDelCore.sueltos };
}

export function cssDeExtensiones(extensiones: TaishoExtensions = {}): CssDeExtensiones {
    let components = '';
    let utilities = '';
    for (const [paquete, e] of porPaquete(extensiones)) {
        for (const g of leida(e, paquete)) {
            const css = g.parse.bloques.map((b) => b.css).join('');
            if (g.slug === undefined) utilities += css ? `\n${css}` : '';
            else components += `\n${css}`;
        }
    }
    return { components, utilities };
}

export interface TokensDeComponente {
    slug: string;
    prefijo: string;
    tokens: Record<string, ValorToken>;
    tipos: Record<string, TipoToken>;
    pares: readonly ParDeComponente[];
    /** Del Core: el tema emite sólo lo que cambia (el CSS del componente trae el valor de fábrica como respaldo). */
    delCore: boolean;
}

type ConTokens = { roots: string[]; tokens?: Record<string, ValorToken>; tipos?: Record<string, TipoToken>; pares?: ParDeComponente[] };

function deComponente(slug: string, c: ConTokens, delCore: boolean): TokensDeComponente | undefined {
    if (!c.tokens || !Object.keys(c.tokens).length || c.roots[0] === undefined) return undefined;
    return { slug, prefijo: c.roots[0], tokens: Object.assign(Object.create(null), c.tokens), tipos: { ...c.tipos }, pares: c.pares ?? [], delCore };
}

export function tokensDeExtensiones(extensiones: TaishoExtensions = {}): TokensDeComponente[] {
    const out: TokensDeComponente[] = [];
    for (const [slug, c] of Object.entries(COMPONENTES_DEL_CORE)) {
        const t = deComponente(slug, c, true);
        if (t) out.push(t);
    }
    for (const [, e] of porPaquete(extensiones)) {
        for (const [slug, c] of Object.entries(e.components ?? {})) {
            const t = deComponente(slug, c, false);
            if (t) out.push(t);
        }
    }
    return out;
}
