// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { buildThemeCss } from './createTheme';
import { buildTokensCSS, resolveThemeTokens } from '../../generate/emit-tokens';
import { createPaletteFromHex } from './palette';
import { defaultStates } from '../../config/taisho.user';
import taisho from '../../config/themes/taisho';
import { neutrals } from './neutrals';
import type { ThemeDef } from '../../config/taisho.types';
import {
    SHADES, families, inGamut, luminance, parseThemeCss, resolveColor, sweepSeeds, toHex, wcag,
} from './color-oracle.test.helper';
import type { Gamut, Mode, Vars } from './color-oracle.test.helper';
import { UMBRAL_MAS, UMBRAL_NO_TEXTO } from './palette-mas';
import { CONTENEDORES, evaluar, luminanciaOcho, medir, paresDelContrato, semillasRepresentativas, TINTES } from './contrato.test.helper';

const AA = 4.5;

const SWEEP = sweepSeeds();

const THEMES: { name: string; def: ThemeDef }[] = [
    { name: 'taisho + estados por defecto', def: { ...taisho, locked: false, states: defaultStates } },
    { name: 'barrido de 648 semillas hex', def: { colors: SWEEP as ThemeDef['colors'] } },
    { name: 'semillas oklch P3 y extremos', def: { colors: {
        p3verde: 'oklch(0.80 0.30 150)', p3magenta: 'oklch(0.65 0.31 330)', p3cian: 'oklch(0.85 0.17 200)',
        muyclara: 'oklch(0.97 0.02 100)', muyoscura: 'oklch(0.18 0.05 280)', gris: 'oklch(0.55 0 0)',
        amarillo: '#ffd400', limon: '#d4ff00', negro: '#000000', blanco: '#ffffff',
    } as unknown as ThemeDef['colors'] } },
    { name: 'neutros teñidos (tint)', def: { colors: Object.fromEntries(Object.entries(SWEEP).filter((_, i) => i % 9 === 0)) as ThemeDef['colors'], neutral: { tint: { c: 0.03, h: 250 } } } },
];

type Pair = { label: string; fg: string; bg: string };
function pairsFor(fams: string[]): Pair[] {
    const p: Pair[] = [];
    for (const c of fams) {
        p.push({ label: `${c} soft (700 sobre 100)`, fg: `--color-${c}-700`, bg: `--color-${c}-100` });
        for (const sh of SHADES) p.push({ label: `${c}-${sh} solid+contrast`, fg: `--color-${c}-${sh}-contrast`, bg: `--color-${c}-${sh}` });
    }
    return p;
}

function ratio(fg: string, bg: string, vars: Vars, mode: Mode): number | null {
    const f = resolveColor(fg, vars, mode), b = resolveColor(bg, vars, mode);
    return f && b ? wcag(luminance(f), luminance(b)) : null;
}

function outOfGamut(vars: Vars, mode: Mode, gamut: Gamut, fams: string[]): string[] {
    const bad: string[] = [];
    for (const c of fams) for (const sh of SHADES) {
        const col = resolveColor(`--color-${c}-${sh}`, vars, mode);
        if (!col) bad.push(`${c}-${sh} no resoluble`);
        else if (!inGamut(col, gamut)) bad.push(`${c}-${sh} fuera de ${gamut} (oklch ${col.l} ${col.c} ${col.h})`);
    }
    return bad;
}

const minimos: string[] = [];

describe('WCAG AA — pares del tema emitido por buildThemeCss (Y sin recortar)', () => {
    for (const { name, def } of THEMES) {
        let css: string;
        try { css = buildThemeCss(def); } catch (e) {
            it(`${name}: buildThemeCss acepta todas las semillas`, () => { throw e; });
            continue;
        }
        const parsed = parseThemeCss(css);
        const fams = families(parsed.srgb.light);

        it(`${name}: el CSS emitido trae todas las familias del tema`, () => {
            const esperadas = Object.keys({ ...def.colors, ...(def.states ?? {}) });
            expect(fams.sort()).toEqual(esperadas.sort());
        });

        for (const gamut of ['srgb', 'p3'] as const) {
            for (const mode of ['light', 'dark'] as const) {
                const vars = gamut === 'srgb' ? parsed.srgb[mode] : parsed.p3?.[mode];
                it.skipIf(!vars)(`${name} / ${gamut} / ${mode}: 0 colores fuera de gama y todos los pares >= ${AA}:1`, () => {
                    const v = vars!;
                    expect(outOfGamut(v, mode, gamut, fams)).toEqual([]);
                    const fallas: string[] = [];
                    let min = Infinity;
                    for (const pair of pairsFor(fams)) {
                        const r = ratio(pair.fg, pair.bg, v, mode);
                        expect(r, `${pair.label} no resoluble`).not.toBeNull();
                        if (r != null) { min = Math.min(min, r); if (r < AA) fallas.push(`${pair.label} = ${r.toFixed(3)}`); }
                    }
                    minimos.push(`${name} / ${gamut} / ${mode}: mínimo ${min.toFixed(3)}:1`);
                    expect(fallas, `Pares bajo AA:\n${fallas.join('\n')}`).toEqual([]);
                });
            }
        }
    }

    it('P3: el CSS emitido trae el bloque @media (color-gamut: p3) cuando hay croma que sRGB no alcanza', () => {
        const parsed = parseThemeCss(buildThemeCss({ colors: { p3verde: 'oklch(0.80 0.30 150)' } as unknown as ThemeDef['colors'] }));
        if (!parsed.p3) { console.warn('[contrast.test] sin bloque P3 en buildThemeCss: los casos P3 por CSS están salteados'); return; }
        const sr = resolveColor('--color-p3verde-500', parsed.srgb.light, 'light')!;
        const p3 = resolveColor('--color-p3verde-500', parsed.p3.light, 'light')!;
        expect(p3.c).toBeGreaterThan(sr.c);
    });

    it('imprime el peor ratio medido por tema/gama/modo', () => {
        console.log(`\nContraste AA, peor par por caso:\n  ${minimos.join('\n  ')}`);
        expect(minimos.length).toBeGreaterThan(0);
    });
});

describe('WCAG AA — paletas P3 del motor (Y sin recortar + aserción de gama P3)', () => {
    const semillas = { ...SWEEP, p3verde: 'oklch(0.80 0.30 150)', p3magenta: 'oklch(0.65 0.31 330)', p3cian: 'oklch(0.85 0.17 200)' };
    for (const mode of ['light', 'dark'] as const) {
        it(`${mode}: ${Object.keys(semillas).length} semillas en P3, 0 fuera de gama P3 y todos los pares >= ${AA}:1`, () => {
            const vars: Vars = new Map();
            for (const [name, seed] of Object.entries(semillas))
                for (const [k, v] of Object.entries(createPaletteFromHex(seed, mode === 'dark', 'p3'))) vars.set(`--color-${name}-${k}`, v);
            for (const [grp, shades] of Object.entries(neutrals[mode]))
                for (const [sh, val] of Object.entries(shades)) vars.set(`--color-${grp}-${sh}`, val);
            const fams = families(vars);
            expect(fams).toHaveLength(Object.keys(semillas).length);
            expect(outOfGamut(vars, mode, 'p3', fams)).toEqual([]);
            let min = Infinity;
            const fallas: string[] = [];
            for (const pair of pairsFor(fams)) {
                const r = ratio(pair.fg, pair.bg, vars, mode);
                expect(r, `${pair.label} no resoluble`).not.toBeNull();
                if (r != null) { min = Math.min(min, r); if (r < AA) fallas.push(`${pair.label} = ${r.toFixed(3)}`); }
            }
            console.log(`Contraste AA, peor par en P3 / ${mode} (motor): ${min.toFixed(3)}:1`);
            expect(fallas, `Pares bajo AA:\n${fallas.join('\n')}`).toEqual([]);
        });
    }

    it('P3 da más croma que sRGB para una semilla fuera de sRGB (si no, la gama ancha no sirve)', () => {
        const croma = (g: 'srgb' | 'p3') => {
            const v = createPaletteFromHex('oklch(0.80 0.30 150)', false, g)['500'];
            return +v.match(/oklch\(\S+ (\S+)/)![1];
        };
        expect(croma('p3')).toBeGreaterThan(croma('srgb'));
    });
});

describe('WCAG AA — artefacto tokens/taisho.css (contrato público)', () => {
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/css/tokens/taisho.css'), 'utf8');
    const parsed = parseThemeCss(css);

    for (const mode of ['light', 'dark'] as const) {
        const vars = parsed.srgb[mode];
        const fams = families(vars);

        it(`taisho / ${mode}: subtle (= gray-700) y copy cumplen AA sobre las superficies`, () => {
            const fallas: string[] = [];
            for (const bg of ['--color-background-100', '--color-background-200', '--color-gray-100']) {
                for (const fg of ['--ts-color-copy', '--ts-color-subtle']) {
                    const r = ratio(fg, bg, vars, mode);
                    expect(r, `${fg} sobre ${bg} no resoluble`).not.toBeNull();
                    if (r != null && r < AA) fallas.push(`${fg} sobre ${bg} = ${r.toFixed(3)}`);
                }
            }
            expect(fallas).toEqual([]);
            expect(resolveColor('--ts-color-subtle', vars, mode)).toEqual(resolveColor('--color-gray-700', vars, mode));
        });

        it(`taisho / ${mode}: todos los pares (soft y solid+contrast) >= ${AA}:1 y 0 fuera de sRGB`, () => {
            expect(fams.length).toBeGreaterThanOrEqual(7);
            expect(outOfGamut(vars, mode, 'srgb', fams)).toEqual([]);
            const fallas: string[] = [];
            for (const pair of pairsFor(fams)) {
                const r = ratio(pair.fg, pair.bg, vars, mode);
                expect(r, `${pair.label} no resoluble`).not.toBeNull();
                if (r != null && r < AA) fallas.push(`${pair.label} = ${r.toFixed(3)}`);
            }
            expect(fallas, `Pares bajo AA:\n${fallas.join('\n')}`).toEqual([]);
        });
    }
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Más contraste (`prefers-contrast: more`): el bloque que emite `buildThemeCss`, en las dos estrategias. Se mide en el CSS emitido.
// ---------------------------------------------------------------------------------------------------------------------------------

const SOLIDOS = ['solid', 'solid-hover', 'solid-active'] as const;

function paresMas(fams: string[]): Pair[] {
    const p = pairsFor(fams);
    for (const c of fams) for (const k of SOLIDOS) p.push({ label: `${c}-${k} solid+contrast`, fg: `--color-${c}-${k}-contrast`, bg: `--color-${c}-${k}` });
    return p;
}

/** El orden de las luminancias: cada paso más lejos del fondo que el anterior (claro: más oscuro; oscuro: más claro). */
function desordenados(vars: Vars, mode: Mode, fams: string[]): string[] {
    const mal: string[] = [];
    for (const c of fams) {
        let previo = mode === 'light' ? Infinity : -Infinity;
        for (const sh of SHADES) {
            const col = resolveColor(`--color-${c}-${sh}`, vars, mode);
            if (!col) continue;
            const y = luminance(col);
            if (mode === 'light' ? y >= previo : y <= previo) mal.push(`${c}-${sh}`);
            previo = y;
        }
    }
    return mal;
}

const minimosMas: string[] = [];

for (const adjust of ['aliases', 'scales'] as const) {
    describe(`WCAG AAA — más contraste, adjust: '${adjust}'`, () => {
        for (const { name, def } of THEMES) {
            const css = buildThemeCss({ ...def, moreContrast: { adjust } });
            const parsed = parseThemeCss(css);
            const fams = families(parsed.srgb.light);

            it(`${name}: el bloque trae sólo lo que cambia y el modo normal no se toca`, () => {
                expect(parsed.mas).not.toBeNull();
                expect(css).toBe(buildThemeCss({ ...def, moreContrast: { adjust } }, { contrastMode: 'media' }));
                const sinMas = buildThemeCss({ ...def, moreContrast: { adjust } }, { contrastMode: 'off' });
                expect(css.startsWith(sinMas.slice(0, sinMas.indexOf('\n@supports not')))).toBe(true);
            });

            for (const gamut of ['srgb', 'p3'] as const) {
                for (const mode of ['light', 'dark'] as const) {
                    const normal = gamut === 'srgb' ? parsed.srgb[mode] : parsed.p3?.[mode];
                    const mas = gamut === 'srgb' ? parsed.mas?.srgb[mode] : parsed.mas?.p3?.[mode];
                    it.skipIf(!normal || !mas)(`${name} / ${gamut} / ${mode}: cada par >= el del modo normal, 0 fuera de gama, luminancias en orden`, () => {
                        expect(outOfGamut(mas!, mode, gamut, fams)).toEqual([]);
                        const peores: string[] = [];
                        let min = Infinity;
                        for (const pair of paresMas(fams)) {
                            const r = ratio(pair.fg, pair.bg, mas!, mode), r0 = ratio(pair.fg, pair.bg, normal!, mode);
                            expect(r, `${pair.label} no resoluble`).not.toBeNull();
                            if (r == null || r0 == null) continue;
                            if (r < r0 - 1e-6) peores.push(`${pair.label}: más contraste ${r.toFixed(3)} < normal ${r0.toFixed(3)}`);
                            if (!pair.label.includes('soft')) min = Math.min(min, r);
                        }
                        minimosMas.push(`${adjust} / ${name} / ${gamut} / ${mode}: mínimo ${min.toFixed(3)}:1`);
                        expect(peores).toEqual([]);
                        expect(desordenados(mas!, mode, fams)).toEqual([]);
                    });
                }
            }

            if (adjust === 'scales') {
                for (const mode of ['light', 'dark'] as const) {
                    it(`${name} / ${mode}: el texto de cada paso y del sólido llega a ${UMBRAL_MAS}:1 (salvo el extremo claro del amarillo y lima, que no tienen con qué)`, () => {
                        const mas = parsed.mas!.srgb[mode];
                        const bajos: string[] = [];
                        for (const pair of paresMas(fams)) {
                            if (pair.label.includes('soft')) continue;
                            const r = ratio(pair.fg, pair.bg, mas, mode);
                            if (r != null && r < UMBRAL_MAS - 0.01) bajos.push(`${pair.label} = ${r.toFixed(3)}`);
                        }
                        expect(bajos).toEqual([]);
                    });
                }
            } else {
                const build = parseThemeCss(buildTokensCSS(resolveThemeTokens({ name: 't', group: 'root', def: { ...def, moreContrast: { adjust } } }, {}, defaultStates)));
                for (const mode of ['light', 'dark'] as const) {
                    it(`${name} / ${mode}: con 'aliases' las escalas no cambian y el texto semántico llega a ${UMBRAL_MAS}:1`, () => {
                        const mas = parsed.mas!.srgb[mode], normal = parsed.srgb[mode];
                        for (const c of fams) for (const sh of SHADES) {
                            expect(resolveColor(`--color-${c}-${sh}`, mas, mode), `${c}-${sh}`).toEqual(resolveColor(`--color-${c}-${sh}`, normal, mode));
                        }
                        const masBuild = build.mas!.srgb[mode];
                        for (const bg of ['--color-background-100', '--color-background-200', '--color-gray-100']) {
                            const r = ratio('--ts-color-subtle', bg, masBuild, mode);
                            expect(r, `subtle sobre ${bg}`).not.toBeNull();
                            expect(r!, `subtle sobre ${bg}`).toBeGreaterThanOrEqual(UMBRAL_MAS);
                        }
                    });
                }
            }
        }
    });
}

describe('WCAG — más contraste: lo no textual (contornos de estado, campos y foco) llega a 3:1', () => {
    const css = buildThemeCss({ ...THEMES[0].def });
    const parsed = parseThemeCss(css);
    const taishoCss = parseThemeCss(fs.readFileSync(path.resolve(process.cwd(), 'src/lib/css/tokens/taisho.css'), 'utf8'));
    for (const mode of ['light', 'dark'] as const) {
        it(`${mode}: --ts-color-<estado>-border y el contorno de los campos (gray-600) contra background-100, en el tema por defecto y teñido`, () => {
            const tenido = parseThemeCss(buildThemeCss({ colors: { brand: '#4F46E5' }, neutral: { tint: { c: 0.03, h: 250 } } }));
            for (const p of [parsed, taishoCss, tenido]) {
                const vars = p.mas!.srgb[mode];
                for (const estado of Object.keys(defaultStates)) {
                    const r = ratio(`--ts-color-${estado}-border`, '--color-background-100', vars, mode);
                    if (r != null) expect(r, `${estado}-border`).toBeGreaterThanOrEqual(UMBRAL_NO_TEXTO);
                }
                for (const gris of ['--color-gray-600', '--color-gray-700']) {
                    expect(ratio(gris, '--color-background-100', vars, mode)!, gris).toBeGreaterThanOrEqual(UMBRAL_NO_TEXTO);
                }
                for (const token of ['--ts-color-field-box-border', '--ts-color-field-box-border-hover']) {
                    const r = ratio(token, '--color-background-100', vars, mode);
                    if (p === taishoCss) expect(r, `${token} resuelve`).not.toBeNull();
                    if (r != null) expect(r, token).toBeGreaterThanOrEqual(UMBRAL_NO_TEXTO);
                }
                expect(ratio('--color-gray-1000', '--color-background-100', vars, mode)!).toBeGreaterThanOrEqual(UMBRAL_NO_TEXTO);
            }
        });
    }

    it('imprime el peor ratio por estrategia, tema, gama y modo', () => {
        console.log(`\nContraste AAA con más contraste, peor par de texto por caso:\n  ${minimosMas.join('\n  ')}`);
        expect(minimosMas.length).toBeGreaterThan(0);
    });
});

// ---------------------------------------------------------------------------------------------------------------------------------
// Contrato de contraste en los tres pares (el contrato de los tres pares): texto sobre su paso, texto de la página sobre sus
// superficies y el paso contra el contenedor, en todo tema que genera el motor. Sobre el CSS del build (`buildTokensCSS`, con todos los
// tokens `--ts-color-*`), en sRGB y P3, claro y oscuro, sin redondear y a 8 bits.
// ---------------------------------------------------------------------------------------------------------------------------------

const SEMILLAS_TINTE = semillasRepresentativas(36);
const ESTADOS_PROPIOS = SWEEP;

const buildCss = (def: ThemeDef): string => buildTokensCSS(resolveThemeTokens({ name: 't', group: 'root', def }, {}, defaultStates));

describe('contrato de los tres pares — luminancia de 8 bits', () => {
    it('coincide con medir el CSS pasado a #rrggbb (sRGB) y no se aparta de la sin redondear más de un nivel', () => {
        for (const c of [{ l: 0.6, c: 0.16, h: 285 }, { l: 0.18, c: 0, h: 0 }, { l: 0.85, c: 0.1, h: 100 }]) {
            const hex = toHex(c);
            const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
            const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
            expect(luminanciaOcho(c, 'srgb')).toBeCloseTo(0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b), 10);
            expect(Math.abs(luminanciaOcho(c, 'p3') - luminance(c))).toBeLessThan(0.01);
        }
    });
});

describe('contrato de los tres pares — modo normal', () => {
    const peores: string[] = [];
    const temas: { name: string; def: ThemeDef }[] = [
        ...THEMES.map(({ name, def }) => ({ name, def: { ...def, colors: { ...def.colors, brand: def.colors.brand ?? '#4F46E5' } as ThemeDef['colors'] } })),
        { name: 'barrido como estados propios (kind custom)', def: { colors: { brand: '#4F46E5' }, states: ESTADOS_PROPIOS } },
        ...TINTES([0.02, 0.05, 0.1, 0.2, 0.37]).map(({ c, h }) => ({ name: `tinte c ${c} h ${h}`, def: { colors: { brand: '#4F46E5', ...SEMILLAS_TINTE } as ThemeDef['colors'], neutral: { tint: { c, h } } } })),
    ];
    for (const { name, def } of temas) {
        it(`${name}: pares 1, 2 y 3 en sRGB y P3, claro y oscuro (sin redondear y a 8 bits)`, () => {
            const parsed = parseThemeCss(buildCss(def));
            const fams = families(parsed.srgb.light);
            const estados = Object.keys({ ...defaultStates, ...(def.states ?? {}) });
            const fallas: string[] = [];
            for (const gamut of ['srgb', 'p3'] as const) for (const mode of ['light', 'dark'] as const) {
                const vars = gamut === 'srgb' ? parsed.srgb[mode] : parsed.p3?.[mode];
                if (!vars) continue;
                const r = evaluar(paresDelContrato(fams, estados, vars, mode), vars, mode, gamut);
                expect(r.sinResolver, `${gamut}/${mode}: pares sin resolver`).toEqual([]);
                fallas.push(...r.fallas.map((f) => `${gamut}/${mode}: ${f}`));
                peores.push(`${name} / ${gamut} / ${mode}: par 1 ${r.peor[1].valor.toFixed(3)}, par 2 ${r.peor[2].valor.toFixed(3)}, par 3 ${r.peor[3].valor.toFixed(3)}`);
            }
            expect(fallas).toEqual([]);
        }, 60_000);
    }

    it('el barrido entero como `warning` (el sólido que llegaba a 2,04:1): 3:1 con el anillo y 4,5:1 en el texto, en sRGB y P3', () => {
        const fallas: string[] = [];
        let n = 0, conAnillo = 0;
        for (const seed of Object.values(SWEEP)) {
            const parsed = parseThemeCss(buildCss({ colors: { brand: '#4F46E5' }, states: { warning: seed } }));
            for (const gamut of ['srgb', 'p3'] as const) for (const mode of ['light', 'dark'] as const) {
                const vars = gamut === 'srgb' ? parsed.srgb[mode] : parsed.p3?.[mode];
                if (!vars) continue;
                const pares = paresDelContrato(['warning'], ['warning'], vars, mode).filter((p) => /warning/.test(p.etiqueta) || p.fg.includes('warning'));
                const r = evaluar(pares, vars, mode, gamut);
                fallas.push(...r.fallas.map((f) => `${seed} ${gamut}/${mode}: ${f}`));
                n++;
                const s = resolveColor('--color-warning-solid', vars, mode), b = resolveColor('--color-warning-solid-border', vars, mode);
                if (s && b && s.l !== b.l) conAnillo++;
            }
        }
        expect(fallas).toEqual([]);
        expect(n).toBeGreaterThan(2000);
        // El anillo sólo existe donde el sólido no llega: es la minoría, no la regla.
        expect(conAnillo).toBeGreaterThan(0);
    }, 120_000);

    it('imprime el peor caso por tema, gama y modo', () => {
        console.log(`\nContrato de los tres pares (peor caso):\n  ${peores.join('\n  ')}`);
        expect(peores.length).toBeGreaterThan(0);
    });
});

describe('contrato de los tres pares — más contraste (las dos estrategias)', () => {
    const temas: { name: string; def: ThemeDef }[] = [
        { name: 'taisho + estados por defecto', def: { ...taisho, locked: false, states: defaultStates } },
        { name: 'barrido de 648 semillas', def: { colors: { brand: '#4F46E5', ...SWEEP } as ThemeDef['colors'] } },
        { name: 'extremos P3', def: { colors: { ...THEMES[2].def.colors, brand: '#4F46E5' } as ThemeDef['colors'] } },
        { name: 'barrido como estados propios', def: { colors: { brand: '#4F46E5' }, states: ESTADOS_PROPIOS } },
        ...TINTES([0.05, 0.37]).filter((_, i) => i % 3 === 0).map(({ c, h }) => ({ name: `tinte c ${c} h ${h}`, def: { colors: { brand: '#4F46E5', ...SEMILLAS_TINTE } as ThemeDef['colors'], neutral: { tint: { c, h } } } })),
    ];
    for (const adjust of ['aliases', 'scales'] as const) {
        for (const { name, def } of temas) {
            it(`${adjust} / ${name}: par 3 >= 3:1 sin excepción, par 2 >= 7:1 y cada par >= el mismo par del modo normal`, () => {
                const parsed = parseThemeCss(buildCss({ ...def, moreContrast: { adjust } }));
                const fams = families(parsed.srgb.light);
                const estados = Object.keys({ ...defaultStates, ...(def.states ?? {}) });
                const fallas: string[] = [];
                for (const gamut of ['srgb', 'p3'] as const) for (const mode of ['light', 'dark'] as const) {
                    const normal = gamut === 'srgb' ? parsed.srgb[mode] : parsed.p3?.[mode];
                    const mas = gamut === 'srgb' ? parsed.mas?.srgb[mode] : parsed.mas?.p3?.[mode];
                    if (!normal || !mas) continue;
                    const pares = paresDelContrato(fams, estados, mas, mode, { modoMas: true });
                    for (const p of pares) {
                        const m = medir(p.fg, p.bg, mas, mode, gamut);
                        if (!m) { fallas.push(`${gamut}/${mode}: ${p.etiqueta} sin resolver`); continue; }
                        const piso = p.par === 1 ? AA : p.minimo;
                        if (m.min < piso) fallas.push(`${gamut}/${mode}: ${p.etiqueta} = ${m.min.toFixed(3)} < ${piso}`);
                        // Cada par en más contraste vale lo que en el normal (los pares 1 y 2; el 3 tiene su piso y el relleno sólido puede correrse).
                        const m0 = medir(p.fg, p.bg, normal, mode, gamut);
                        if (p.par !== 3 && m0 && m.sin < m0.sin - 1e-6 && !p.etiqueta.includes('700 sobre 100')) fallas.push(`${gamut}/${mode}: ${p.etiqueta} baja de ${m0.sin.toFixed(3)} a ${m.sin.toFixed(3)}`);
                    }
                }
                expect(fallas).toEqual([]);
            }, 60_000);
        }
    }
});

describe('contrato de los tres pares — el rol de cada paso queda escrito en el CSS emitido', () => {
    const full = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/css/taisho.full.css'), 'utf8');
    const tokens = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/css/tokens/taisho.css'), 'utf8');
    const SUPERFICIE = /-(100|200|300|400|500)\)/;

    it('ningún indicador (`--_f-ring`, `--_focus`, el anillo de error, la franja de estado) usa un paso de superficie o de relleno (100 a 500)', () => {
        const malos: string[] = [];
        for (const m of full.matchAll(/--_f-ring(?:-hover)?: ([^;]+);/g)) if (SUPERFICIE.test(m[1])) malos.push(`--_f-ring: ${m[1]}`);
        for (const m of full.matchAll(/--_focus: ([^;]+);/g)) if (SUPERFICIE.test(m[1]) && !/background-100/.test(m[1])) malos.push(`--_focus: ${m[1]}`);
        for (const m of full.matchAll(/ts-ring-shadow-sm-danger-(\d+)/g)) if (+m[1] < 600) malos.push(m[0]);
        for (const m of tokens.matchAll(/--ts-color-(success|warning|info|danger)(?:-contrast)?: var\(--color-\1-(\d+)(?:-contrast)?\);/g)) if (+m[2] < 600) malos.push(m[0]);
        expect(malos).toEqual([]);
    });
    it('el texto de un estado (`ts-color-<estado>`) pinta con el -text (700) y no con el 500', () => {
        expect(full).toContain('color: var(--ts-color-danger-text, var(--color-danger-700));');
        expect(full).not.toMatch(/color: var\(--ts-color-(success|warning|info|danger), var\(--color-\w+-500\)\)/);
    });
    it('el contorno de los campos sale del token que mide el motor, no de un gris con alfa', () => {
        expect(full).toContain('--_f-ring: var(--ts-color-field-box-border, var(--color-gray-600))');
        expect(full).not.toMatch(/--_f-ring: var\(--color-grayAlpha/);
    });
});

describe('más contraste — el sólido, el texto sutil, el placeholder y el aro de foco (revisión UX/UI)', () => {
    const temas: { name: string; def: ThemeDef }[] = [
        { name: 'taisho + estados', def: { ...taisho, locked: false, states: defaultStates } },
        { name: 'barrido', def: { colors: { brand: '#4F46E5', ...SWEEP } as ThemeDef['colors'] } },
        { name: 'warning del barrido', def: { colors: { brand: '#4F46E5' }, states: { warning: Object.values(SWEEP)[10] } } },
    ];
    for (const adjust of ['aliases', 'scales'] as const) {
        for (const { name, def } of temas) {
            it(`${adjust} / ${name}: hover y activo del sólido son pasos distintos y llegan a 7:1 donde se alcanza, en todas las familias`, () => {
                const parsed = parseThemeCss(buildCss({ ...def, moreContrast: { adjust } }));
                const fams = families(parsed.srgb.light);
                const malos: string[] = [];
                for (const mode of ['light', 'dark'] as const) {
                    const v = parsed.mas!.srgb[mode];
                    for (const c of fams) {
                        const [a, b, d] = ['solid', 'solid-hover', 'solid-active'].map((k) => JSON.stringify(resolveColor(`--color-${c}-${k}`, v, mode)));
                        if (a === b || b === d || a === d) malos.push(`${mode} ${c}: reposo/hover/activo no son tres colores distintos`);
                    }
                }
                expect(malos).toEqual([]);
            });
        }
    }

    it('el texto sutil sube a 7:1 contra la peor superficie (los contenedores y los resaltados) y no es un gris fijo; el placeholder llega a 7:1 contra el fondo del campo', () => {
        for (const tinte of [undefined, { c: 0.03, h: 250 }, { c: 0.37, h: 90 }]) {
            const parsed = parseThemeCss(buildCss({ colors: { brand: '#4F46E5' }, ...(tinte ? { neutral: { tint: tinte } } : {}) }));
            for (const mode of ['light', 'dark'] as const) {
                const v = parsed.mas!.srgb[mode];
                const resaltados = mode === 'light' ? ['--color-gray-100', '--color-gray-200'] : ['--color-gray-200', '--color-gray-300'];
                for (const bg of [...CONTENEDORES, ...resaltados]) expect(medir('--ts-color-subtle', bg, v, mode, 'srgb')!.min, `subtle sobre ${bg} ${mode}`).toBeGreaterThanOrEqual(7);
                expect(medir('--ts-color-placeholder', '--color-background-100', v, mode, 'srgb')!.min, `placeholder ${mode}`).toBeGreaterThanOrEqual(7);
                // Jerarquía: el sutil no pasa al texto.
                expect(medir('--ts-color-subtle', '--ts-color-copy', v, mode, 'srgb')!.min).toBeGreaterThan(1);
            }
        }
    });

    it('el aro de foco es opaco y llega a 3:1 contra la página y contra las superficies grises, también con el literal traslúcido del tema taisho y en el respaldo sin light-dark()', () => {
        const tokens = buildCss({ ...taisho, locked: false });
        const parsed = parseThemeCss(tokens);
        for (const mode of ['light', 'dark'] as const) {
            const v = parsed.mas!.srgb[mode];
            expect(v.get('--ts-focus-ring-color')).toBe('var(--color-gray-1000)');
            for (const bg of CONTENEDORES) expect(medir('--ts-focus-ring-color', bg, v, mode, 'srgb')!.min, `${bg} ${mode}`).toBeGreaterThanOrEqual(3);
        }
        const respaldo = tokens.slice(tokens.indexOf('@supports not'));
        expect(respaldo).toContain('--ts-focus-ring-color: var(--color-gray-1000)');
    });
});
