// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { buildComponentsCSS } from './emit-components';
import { erroresDeMeta } from './extension';
import { COMPONENTES } from './naming-table';
import { NOMBRE_ESCALA } from './resolve-extend';
import { manifiestoDelCore } from './registro';
import { COMPONENTES_DEL_CORE } from './tokens-core';
import { defaultScales } from '../config/scales';
import type { ThemeEntry } from '../config/taisho.types';
import { resolveThemeTokens } from './emit-tokens';

const entradas = Object.entries(COMPONENTES_DEL_CORE);

describe('el registro de tokens del Core (COMPONENTES_DEL_CORE)', () => {
    it('cada slug es un componente del manifiesto y su primera raíz, una raíz del Core', () => {
        for (const [slug, c] of entradas) {
            expect(Object.keys(manifiestoDelCore.componentes), slug).toContain(slug);
            expect(COMPONENTES as readonly string[], `${slug}: ${c.roots[0]}`).toContain(c.roots[0]);
        }
    });
    it('cada clave es un nombre válido y cada token declara su tipo', () => {
        for (const [slug, c] of entradas) {
            for (const k of Object.keys(c.tokens ?? {})) {
                expect(NOMBRE_ESCALA.test(k), `${slug}.${k}`).toBe(true);
                expect(c.tipos?.[k], `${slug}.${k} sin tipo`).toBeDefined();
            }
        }
    });
    it('los tipos y los pares cuadran con los tokens', () => {
        for (const [slug, c] of entradas) expect(erroresDeMeta(slug, c), slug).toEqual([]);
    });
    it('el CSS del componente trae el valor de fábrica de cada token de texto como respaldo', () => {
        const css = buildComponentsCSS({ brand: '#4F46E5' }, { success: '#16A34A', warning: '#D97706', danger: '#DC2626', info: '#2563EB' }, defaultScales);
        for (const [slug, c] of entradas) {
            for (const [k, v] of Object.entries(c.tokens ?? {})) {
                if (typeof v === 'string') expect(css, `${slug}: --ts-${c.roots[0]}-${k}`).toContain(`var(--ts-${c.roots[0]}-${k}, ${v})`);
            }
        }
    });
});

describe('Carousel: los colores de los puntos se miden contra su superficie (3:1, 1.4.11)', () => {
    const avisos = (cambios: Record<string, string>) =>
        resolveThemeTokens(
            { name: 'x', group: 'root', def: { colors: { brand: '#4F46E5' }, components: { carousel: cambios } } } as ThemeEntry,
            {},
            { success: '#16A34A', warning: '#D97706', danger: '#DC2626', info: '#2563EB' },
        ).warnings.filter((w) => w.code === 'contrast-pair-override');
    it('un punto en reposo casi invisible avisa, en claro y en oscuro', () => {
        const a = avisos({ 'dot-color': '#eeeeee' });
        expect(a.length).toBeGreaterThan(0);
        expect(a[0].params).toMatchObject({ fg: '--ts-carousel-dot-color', bg: '--ts-carousel-dot-surface', target: 3 });
    });
    it('un color que llega no avisa', () => expect(avisos({ 'dot-color-active': '#111111' }).filter((w) => (w.params as { mode: string }).mode === 'light')).toEqual([]));
});
