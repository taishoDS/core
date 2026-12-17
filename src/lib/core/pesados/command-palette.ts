// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import { ficha as commandPalette, cargando } from '../command-palette';
import { ficha as listbox } from '../listbox';

export const modulos = { commandPalette, listbox };
export const api = { setCommandPaletteLoading: cargando };
