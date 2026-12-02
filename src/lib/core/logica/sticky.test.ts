// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { offsetTotal } from './sticky';

describe('offsetTotal', () => {
    it('sin pegajosos no hay valor: la variable se quita', () => {
        expect(offsetTotal([])).toBeNull();
        expect(offsetTotal([0, 0])).toBeNull();
    });

    it('un solo pegajoso publica su alto', () => {
        expect(offsetTotal([64])).toBe('64px');
    });

    it('con varios a la vez suma sus altos', () => {
        expect(offsetTotal([64, 49, 27])).toBe('140px');
    });

    it('redondea cada alto hacia arriba: un subpíxel de menos dejaría un hilo del control tapado', () => {
        expect(offsetTotal([48.2, 0.4])).toBe('50px');
    });
});
