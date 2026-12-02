// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
/**
 * Cómo se activa el modo de más contraste.
 * - `media` (predeterminado): sigue `prefers-contrast: more` del sistema operativo.
 * - `off`: no se emite (el CSS queda idéntico al de antes de la 0.18).
 */
export type ContrastMode = 'media' | 'off';

export const MEDIA_MAS = '(prefers-contrast: more)';
