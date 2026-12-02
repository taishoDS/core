// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { contornoDeCaja, contornoDeCampo } from './contornos';
import type { NeutralMap } from './neutrals';
import { luzOscuro } from './opciones';

/**
 * Los tokens `--ts-color-<nombre>` del tema que no son de un estado, tal como salen de fábrica con los neutros efectivos del tema. El contorno
 * de los campos (`field-border`, y `field-box-border` para la caja de los campos) lo elige el motor midiendo (`contornos.ts`); el resto son alias de los grises.
 */
export function semanticosDeFabrica(eff: { light: NeutralMap; dark: NeutralMap }, effP3?: { light: NeutralMap; dark: NeutralMap }): Record<string, string> {
    const contorno = contornoDeCampo(eff), caja = contornoDeCaja(eff, effP3);
    return {
        heading: 'var(--color-gray-1000)',
        copy: 'var(--color-gray-1000)',
        subtle: 'var(--color-gray-700)',
        label: 'var(--color-gray-1000)',
        btn: 'var(--color-gray-1000)',
        highlight: luzOscuro('var(--color-gray-100)', 'var(--color-gray-200)'),
        'highlight-strong': luzOscuro('var(--color-gray-200)', 'var(--color-gray-300)'),
        'toggle-thumb': luzOscuro('var(--color-background-100)', 'var(--color-gray-1000)'),
        'toggle-icon': luzOscuro('var(--color-gray-1000)', 'var(--color-gray-100)'),
        'field-border': contorno.reposo,
        'field-border-hover': contorno.hover,
        'field-box-border': caja.reposo,
        'field-box-border-hover': caja.hover,
    };
}
