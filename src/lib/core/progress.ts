// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { setVars } from './vars';
import { P } from './dom';

export const RELLENO = '[data-progress-fill]';

export function pintar(relleno: HTMLElement): void {
    const v = relleno.getAttribute(`${P}value`);
    // Un valor que no es número (`abc`) no se escribe: la hoja lee el atributo y, si tampoco sirve, queda en 0 %.
    setVars(relleno, { '--ts-progress-value': v === null || v.trim() === '' || !Number.isFinite(Number(v)) ? null : `${v}%` });
}

export const ficha = {
    RELLENO,
    pintar,
};
