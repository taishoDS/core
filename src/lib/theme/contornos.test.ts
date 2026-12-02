// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, expect, it } from 'vitest';
import { contornoDeCaja, contornoDeCajaModo, contornoDeCampo, pasoDeContorno, PESO_SUAVE, RIEL } from './contornos';
import { effectiveNeutrals } from './neutrals';
import { SHADES } from './palette';
import { contenedores, contrasteContraContenedores, superficieNeutra } from './palette-contrato';

describe('contorno de los campos: el gris que el motor elige midiendo', () => {
    it('con los neutros de fábrica es gray-600, y el hover el siguiente (gray-700), en los dos modos', () => {
        const c = contornoDeCampo(effectiveNeutrals());
        expect(c.reposo).toBe('var(--color-gray-600)');
        expect(c.hover).toBe('var(--color-gray-700)');
    });

    it('llega a 3:1 contra los tres contenedores y el riel del interruptor apagado con cualquier tinte, en los dos modos', () => {
        for (const c of [0.02, 0.1, 0.2, 0.37]) for (let h = 0; h < 360; h += 30) {
            const eff = effectiveNeutrals({ tint: { c, h } });
            for (const modo of ['light', 'dark'] as const) {
                const p = pasoDeContorno(modo, eff);
                expect(p.llega, `c ${c} h ${h} ${modo}`).toBe(true);
                expect(contrasteContraContenedores(eff[modo].gray[SHADES[p.reposo]], [...contenedores(modo, eff), superficieNeutra(modo, 'gray', RIEL[modo], eff)])).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('con grises fijados a mano más claros elige un paso más oscuro; si ninguno llega, lo dice (llega: false)', () => {
        const eff = effectiveNeutrals({ light: { gray: { '600': 'oklch(0.85 0 0)', '700': 'oklch(0.8 0 0)' } } });
        const p = pasoDeContorno('light', eff);
        expect(p.llega).toBe(true);
        expect(p.reposo).toBeGreaterThan(5);
        const todosClaros = effectiveNeutrals({ light: { gray: Object.fromEntries(['600', '700', '800', '900', '1000'].map((k) => [k, 'oklch(0.9 0 0)'])) } });
        expect(pasoDeContorno('light', todosClaros).llega).toBe(false);
    });

    it('si cada modo elige un paso distinto, el token trae light-dark()', () => {
        const eff = effectiveNeutrals({ light: { gray: { '600': 'oklch(0.85 0 0)' } } });
        expect(contornoDeCampo(eff).reposo).toMatch(/^light-dark\(var\(--color-gray-\d+\), var\(--color-gray-600\)\)$/);
    });
});

describe('contorno de la caja de campo: el gris más claro que llega a 3:1', () => {
    const mezclaDe = (m: ReturnType<typeof contornoDeCajaModo>) => m.reposo;

    it('con los neutros de fábrica es la mezcla suave de gray-600 con gray-500 (80/20) en los dos modos, y el hover el punto medio con el 700', () => {
        const c = contornoDeCaja(effectiveNeutrals());
        expect(PESO_SUAVE).toBe(80);
        expect(c.reposo).toBe('color-mix(in oklab, var(--color-gray-600) 80%, var(--color-gray-500))');
        expect(c.hover).toBe('color-mix(in oklab, var(--color-gray-600) 50%, var(--color-gray-700))');
    });

    it('es más claro que el contorno de los controles (gray-600) y llega a 3:1 contra los tres contenedores con cualquier tinte, en los dos modos', () => {
        for (const c of [0.02, 0.1, 0.2, 0.37]) for (let h = 0; h < 360; h += 30) {
            const eff = effectiveNeutrals({ tint: { c, h } });
            for (const modo of ['light', 'dark'] as const) {
                const m = contornoDeCajaModo(modo, eff);
                expect(m.llega, `c ${c} h ${h} ${modo}`).toBe(true);
                expect(m.ratio, `c ${c} h ${h} ${modo}`).toBeGreaterThanOrEqual(3);
            }
        }
    });

    it('con grises fijados a mano más claros, el piso manda: elige un paso más oscuro (entero) que sí llega; si ninguno llega, lo dice', () => {
        const eff = effectiveNeutrals({ light: { gray: { '500': 'oklch(0.85 0 0)', '600': 'oklch(0.80 0 0)', '700': 'oklch(0.75 0 0)' } } });
        const m = contornoDeCajaModo('light', eff);
        expect(m.llega).toBe(true);
        expect(m.ratio).toBeGreaterThanOrEqual(3);
        expect(mezclaDe(m)).not.toBe('color-mix(in oklab, var(--color-gray-600) 80%, var(--color-gray-500))');
        const todosClaros = effectiveNeutrals({ light: { gray: Object.fromEntries(['500', '600', '700', '800', '900', '1000'].map((k) => [k, 'oklch(0.9 0 0)'])) } });
        expect(contornoDeCajaModo('light', todosClaros).llega).toBe(false);
    });

    it('si cada modo elige distinto, el token trae light-dark()', () => {
        const eff = effectiveNeutrals({ light: { gray: { '500': 'oklch(0.85 0 0)', '600': 'oklch(0.80 0 0)' } } });
        expect(contornoDeCaja(eff).reposo).toMatch(/^light-dark\(/);
    });
});
