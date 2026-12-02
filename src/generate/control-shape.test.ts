// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { describe, it, expect } from 'vitest';
import { deriveThemeVocabulary, type TaishoConfig } from './vocabulary';
import { resolveThemeTokens, buildTokensCSS } from './emit-tokens';
import { buildThemeCss } from '../lib/theme/createTheme';
import { buildRepoConfig } from '../config/pipeline';
import { ConfigError } from './errores-config';
import { configErrorLine } from './mensajes-errores';
import type { ThemeDef } from '../config/taisho.types';

const repo = buildRepoConfig();
const MIO: ThemeDef = { colors: { brand: '#3b82f6' } };
const conTema = (def: Partial<ThemeDef>): TaishoConfig => ({ ...repo, themes: { ...repo.themes, mio: { ...MIO, ...def } } });
const tokensDe = (config: TaishoConfig) => {
    const v = deriveThemeVocabulary(config);
    const entry = v.themeEntries.find((e) => e.name === 'mio')!;
    return buildTokensCSS(resolveThemeTokens(entry, v.userFonts, v.defaultStates, v.userScales));
};

describe('controlShape en el build', () => {
    it("'scale' (o sin la opción) no emite nada: cero bytes", () => {
        expect(tokensDe(conTema({ controlShape: 'scale' }))).toBe(tokensDe(conTema({})));
        expect(tokensDe(conTema({}))).not.toContain('--ts-control-radius');
    });
    it("'pill' emite el radio completo y la forma redonda", () => {
        const css = tokensDe(conTema({ controlShape: 'pill' }));
        expect(css).toContain('--ts-control-radius: var(--ts-radius-full);');
        expect(css).toContain('--ts-control-corner-shape: round;');
    });
    it('un valor inválido corta el build con control-shape-invalid', () => {
        try { deriveThemeVocabulary(conTema({ controlShape: 'oval' } as unknown as Partial<ThemeDef>)); expect.unreachable(); } catch (e) {
            expect(e).toBeInstanceOf(ConfigError);
            const err = (e as ConfigError).errors[0]!;
            expect(err).toMatchObject({ path: 'themes.mio.controlShape', code: 'control-shape-invalid' });
            expect(configErrorLine(err, 'es')).toContain("'scale' o 'pill'");
            expect(configErrorLine(err, 'en')).toContain("'scale' or 'pill'");
        }
    });
});

describe('controlShape en createTheme', () => {
    it("'pill' escribe los dos tokens", () => {
        const css = buildThemeCss({ ...MIO, controlShape: 'pill' });
        expect(css).toContain('--ts-control-radius:var(--ts-radius-full);--ts-control-corner-shape:round;');
    });
    it("'scale' explícito los deja en initial (vuelve a la escala en vivo)", () => {
        expect(buildThemeCss({ ...MIO, controlShape: 'scale' })).toContain('--ts-control-radius:initial;--ts-control-corner-shape:initial;');
    });
    it('sin la opción no escribe nada', () => {
        expect(buildThemeCss(MIO)).not.toContain('--ts-control');
    });
});
