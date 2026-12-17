// TaishoDS Core — Copyright (c) 2026 Pablo Di Filippo. Licencia MIT (ver LICENSE).
import {
    buildMonthMatrix,
    clampDateTime,
    clampMonth,
    dateTimePattern,
    dayPeriodLabels,
    formatDisplayDateTime,
    formatInputDateTime,
    from12Hour,
    parseIsoDateTime,
    resolveHourCycle,
    resolvePastedTime,
    resolveTypedDateTime,
    to12Hour,
    toIsoDateTime,
    withTime,
    datePattern,
    monthOptions,
    yearOptions,
    startOfMonth,
    moveCellKey,
    typedYear,
    typeDigit,
    timeValueText,
    MONTH_COLS,
    YEAR_COLS,
    YEAR_PAGE,
    displayForFocus,
    focusInView,
    monthRangeLabel,
    normalizeVisibleMonths,
    visibleMonthList,
    weekNumberOfRow,
    formatDisplay,
    formatDisplayRange,
    formatFull,
    formatInput,
    isSameDay,
    isSameMonth,
    isUnavailable,
    labelWithMarks,
    marksOn,
    marksText,
    monthYearCompact,
    monthYearShort,
    monthYearLabel,
    monthYearName,
    moveFocusByKey,
    orderRange,
    parseDates,
    parseMarks,
    parseRange,
    parseWeekdays,
    presetAvailable,
    rangeState,
    resolvePresetAttr,
    resolveTyped,
    resolveTypedRange,
    serializeRange,
    startOfDay,
    toIsoDate,
    weekdayNames,
    type DateRange,
} from './logica/date-picker';
import { showClearButton } from './logica/input';
import { setVars } from './vars';
import { P, avisar, claseDS, esRtl } from './dom';
import type { TsChangeDetail } from './eventos';
import { localeDe, textoDe } from './textos';

const TEXTOS = {
    es: {
        chooseMonthYear: (label: string) => `Elegir mes y año, ${label}`,
        chooseYear: (year: string) => `Elegir año, ${year}`,
        monthGrid: (year: string) => `Meses de ${year}`,
        yearGrid: (from: string, to: string) => `Años, de ${from} a ${to}`,
        yearRange: (from: string, to: string) => `Años ${from}–${to}`,
        prevYear: 'Año anterior',
        nextYear: 'Año siguiente',
        prevYears: 'Años anteriores',
        nextYears: 'Años siguientes',
    },
    en: {
        chooseMonthYear: (label: string) => `Choose month and year, ${label}`,
        chooseYear: (year: string) => `Choose year, ${year}`,
        monthGrid: (year: string) => `Months of ${year}`,
        yearGrid: (from: string, to: string) => `Years, ${from} to ${to}`,
        yearRange: (from: string, to: string) => `Years ${from}–${to}`,
        prevYear: 'Previous year',
        nextYear: 'Next year',
        prevYears: 'Previous years',
        nextYears: 'Next years',
    },
};

const DATEPICKER = '.ts.datepicker';
const CAMPO = '.ts.datepicker-field';
const VALOR = '.ts.datepicker-value';
const DISPARADOR = '.ts.datepicker-trigger';

const iso = toIsoDate;

function desdeIso(s: string | null): Date | null {
    if (!s) return null;
    if (s.includes('T')) return parseIsoDateTime(s);
    const [a, m, d] = s.split('-').map(Number);
    return Number.isFinite(a) && Number.isFinite(m) && Number.isFinite(d)
        ? new Date(a, m - 1, d)
        : null;
}

const leerFecha = (raiz: HTMLElement, attr: string) => desdeIso(raiz.getAttribute(P + attr));

const conHora = (raiz: HTMLElement) => raiz.getAttribute(`${P}granularity`) === 'minute' && !raiz.hasAttribute(`${P}range`);
const cicloDe = (raiz: HTMLElement) => resolveHourCycle(Number(raiz.getAttribute(`${P}hour-cycle`)) as 12 | 24, raiz.getAttribute(`${P}locale`) ?? localeDe(raiz));
const conHoraVigente = (raiz: HTMLElement, dia: Date) => {
    const d = diaDe(raiz);
    return toIsoDateTime(clampDateTime(withTime(dia, d?.getHours() ?? 0, d?.getMinutes() ?? 0), leerFecha(raiz, 'min'), leerFecha(raiz, 'max')));
};

const esRango = (raiz: HTMLElement) => raiz.hasAttribute(`${P}range`);
const rangoDe = (raiz: HTMLElement): DateRange | null => (esRango(raiz) ? parseRange(raiz.getAttribute(`${P}value`)) : null);
const diaDe = (raiz: HTMLElement) => (esRango(raiz) ? null : leerFecha(raiz, 'value'));

function marcarRango(b: HTMLElement, dia: Date, r: DateRange | null, previa: boolean): void {
    const e = rangeState(dia, r);
    b.classList.toggle('is-selected', e.start || e.end);
    b.classList.toggle('is-range-start', e.start);
    b.classList.toggle('is-range-end', e.end);
    b.classList.toggle('is-in-range', e.between && !previa);
    b.classList.toggle('is-range-preview', e.between && previa);
    b.setAttribute('aria-selected', String(e.start || e.end || e.between));
}

function anunciar(raiz: HTMLElement): void {
    const estado = raiz.querySelector(`[${P}date-status]`);
    const ancla = leerFecha(raiz, 'anchor');
    if (estado) {
        estado.textContent = ancla
            ? (estado.getAttribute(`${P}end-text`) ?? '').replace('{start}', formatFull(ancla, raiz.getAttribute(`${P}locale`) ?? localeDe(raiz)))
            : '';
    }
}

function previsualizar(raiz: HTMLElement, ancla: Date, hasta: Date): void {
    const r = orderRange(ancla, hasta);
    for (const b of raiz.querySelectorAll<HTMLElement>(`[${P}date-day]`)) {
        marcarRango(b, desdeIso(b.getAttribute(`${P}value`))!, r, true);
    }
}

export function alApuntar(destino: Element): void {
    const raiz = destino.closest<HTMLElement>(`[${P}date-picker]`);
    const ancla = raiz && leerFecha(raiz, 'anchor');
    if (!raiz || !ancla) return;
    const dia = destino.closest(`[${P}date-day]`);
    previsualizar(raiz, ancla, desdeIso(dia?.getAttribute(`${P}value`) ?? null) ?? leerFecha(raiz, 'focused') ?? ancla);
}

const mesesDe = (raiz: HTMLElement) => normalizeVisibleMonths(Number(raiz.getAttribute(`${P}visible-months`)));
const zonaDias = (raiz: HTMLElement) => raiz.querySelector<HTMLElement>(`[${P}date-months], [${P}date-grid]`);

const dos = (n: number) => String(n).padStart(2, '0');
const rangoHora = (parte: string, ciclo: 12 | 24) => (parte === 'minute' ? { min: 0, max: 59 } : ciclo === 12 ? { min: 1, max: 12 } : { min: 0, max: 23 });
const partesHora = (raiz: HTMLElement) => ['hour', 'minute'].flatMap((p) => raiz.querySelector<HTMLInputElement>(`input[${P}date-time="${p}"]`) ?? []);

function ponerValorHora(input: HTMLInputElement, parte: string, valor: number, ciclo: 12 | 24, periodo: string, locale: string): void {
    const r = rangoHora(parte, ciclo);
    input.value = dos(valor);
    input.setAttribute('aria-valuenow', String(valor));
    input.setAttribute('aria-valuemin', String(r.min));
    input.setAttribute('aria-valuemax', String(r.max));
    input.setAttribute('aria-valuetext', timeValueText(parte === 'minute' ? 'minute' : 'hour', valor, ciclo, periodo, locale));
}

function pintarHora(raiz: HTMLElement, locale: string): void {
    if (!conHora(raiz)) return;
    const d = diaDe(raiz);
    const ciclo = cicloDe(raiz);
    const { hour, pm } = to12Hour(d?.getHours() ?? 0);
    const periodos = dayPeriodLabels(locale);
    for (const input of partesHora(raiz)) {
        const parte = input.getAttribute(`${P}date-time`)!;
        input.disabled = !d;
        ponerValorHora(input, parte, parte === 'hour' ? (ciclo === 12 ? hour : (d?.getHours() ?? 0)) : (d?.getMinutes() ?? 0), ciclo, pm ? periodos.pm : periodos.am, locale);
    }
    const periodo = raiz.querySelector<HTMLElement>(`[${P}segmented][${P}date-time="period"]`);
    if (!periodo) return;
    periodo.classList.toggle('is-disabled', !d);
    if (d) periodo.removeAttribute('aria-disabled');
    else periodo.setAttribute('aria-disabled', 'true');
    for (const op of periodo.querySelectorAll<HTMLButtonElement>(`[${P}segmented-option]`)) {
        const activa = op.getAttribute(`${P}value`) === (pm ? 'pm' : 'am');
        op.disabled = !d;
        op.setAttribute('aria-checked', String(activa));
        op.tabIndex = activa ? 0 : -1;
        op.classList.toggle('is-selected', activa);
        op.classList.toggle('variant-secondary', activa);
        op.classList.toggle('variant-tertiary', !activa);
    }
}

function cambiarHora(raiz: HTMLElement, parte: string, dato: string | number): void {
    const d = diaDe(raiz);
    if (!d) return;
    const ciclo = cicloDe(raiz);
    let [h, m] = [d.getHours(), d.getMinutes()];
    if (parte === 'hour') h = ciclo === 12 ? from12Hour(Number(dato), to12Hour(h).pm) : Number(dato);
    else if (parte === 'minute') m = Number(dato);
    else if (parte === 'time') [h, m] = [Math.floor(Number(dato) / 60), Number(dato) % 60];
    else h = from12Hour(to12Hour(h).hour, dato === 'pm');
    const v = clampDateTime(withTime(d, h, m), leerFecha(raiz, 'min'), leerFecha(raiz, 'max'));
    if (v.getTime() !== d.getTime()) confirmar(raiz, toIsoDateTime(v), iso(v));
    queueMicrotask(() => pintar(raiz));
}

function celdaDow(nombre: string, texto: string): HTMLElement {
    const dow = document.createElement('span');
    dow.className = claseDS('calendar-dow');
    dow.setAttribute('role', 'columnheader');
    dow.setAttribute('aria-label', nombre);
    dow.textContent = texto;
    return dow;
}

function celdasDow(raiz: HTMLElement, locale: string, semana0: 0 | 1): HTMLElement[] {
    const dias = weekdayNames(locale, semana0).map((n) => celdaDow(n, n));
    if (!raiz.hasAttribute(`${P}week-numbers`)) return dias;
    return [celdaDow(raiz.getAttribute(`${P}week-column`) ?? '', raiz.getAttribute(`${P}week-short`) ?? ''), ...dias];
}

function celdaSemana(raiz: HTMLElement, semana: Date[], conDias: boolean): HTMLElement {
    const celda = document.createElement('span');
    celda.className = claseDS('calendar-week-number');
    celda.setAttribute('role', conDias ? 'rowheader' : 'gridcell');
    if (conDias) {
        const n = String(weekNumberOfRow(semana));
        celda.setAttribute('aria-label', (raiz.getAttribute(`${P}week-numbers`) ?? '').replace('{n}', n));
        celda.textContent = n;
    }
    return celda;
}

const inicioSemana = (raiz: HTMLElement): 0 | 1 => (raiz.getAttribute(`${P}week-start`) === '0' ? 0 : 1);

const reglas = new WeakMap<HTMLElement, (d: Date) => boolean>();

const bloqueado = (dia: Element) => dia.getAttribute('aria-disabled') === 'true';

const fuentesDe = (raiz: HTMLElement) => ({
    min: leerFecha(raiz, 'min'),
    max: leerFecha(raiz, 'max'),
    dates: parseDates(raiz.getAttribute(`${P}disabled-dates`)),
    weekdays: parseWeekdays(raiz.getAttribute(`${P}disabled-weekdays`)),
    fn: reglas.get(raiz),
});

function sincronizarAtajos(raiz: HTMLElement): void {
    const fuentes = fuentesDe(raiz);
    for (const b of raiz.closest('[popover]')?.querySelectorAll(`[${P}date-preset]`) ?? []) {
        const v = resolvePresetAttr(b.getAttribute(`${P}date-preset`), esRango(raiz), new Date(), inicioSemana(raiz));
        b.setAttribute('aria-disabled', String(!v || !presetAvailable(v, fuentes)));
    }
}

function enfocadaDeHoy(mes: Date, cantidad: number): Date {
    return focusInView(startOfDay(new Date()), mes, cantidad);
}

// ─── Vistas de mes y de año ──────────────────────────────────────────────────────────────────────
// El título abre la grilla de meses y, desde ella, la de años, en el lugar de la grilla de días. El estado vive en la raíz:
// `data-ts-view` (month | year; sin él, los días) y `data-ts-cursor` (el mes de la vista de meses o el año de la de años donde está el foco).
type Vista = 'month' | 'year';

const vistaDe = (raiz: HTMLElement): Vista | null => {
    const v = raiz.getAttribute(`${P}view`);
    return v === 'month' || v === 'year' ? v : null;
};
const mesVisible = (raiz: HTMLElement) => startOfMonth(leerFecha(raiz, 'month') ?? rangoDe(raiz)?.start ?? diaDe(raiz) ?? startOfDay(new Date()));
const cursorDe = (raiz: HTMLElement) => leerFecha(raiz, 'cursor') ?? mesVisible(raiz);
const rejillaDe = (raiz: HTMLElement, v: Vista) => raiz.querySelector<HTMLElement>(`[${P}date-view="${v}"]`);
const aniosDe = (raiz: HTMLElement, cursor: Date) => yearOptions(cursor, new Date(), leerFecha(raiz, 'min'), leerFecha(raiz, 'max')).map((o) => Number(o.value));
const celdaActiva = (raiz: HTMLElement) => raiz.querySelector<HTMLElement>(`[${P}date-view]:not([hidden]) [tabindex="0"]`);
const ENTRADA = new WeakMap<HTMLElement, { texto: string; en: number }>();
const ETIQUETAS = new WeakMap<Element, string>();

function etiquetaDeFlecha(boton: HTMLElement | null, nueva: string | null): void {
    if (!boton) return;
    if (!ETIQUETAS.has(boton)) ETIQUETAS.set(boton, boton.getAttribute('aria-label') ?? '');
    boton.setAttribute('aria-label', nueva ?? ETIQUETAS.get(boton)!);
}

/** La cabecera del calendario cabe en su ancho: ni se desborda ni el botón del título quedó apretado entre las flechas. Con el calendario sin mostrar no hay nada que medir y se da por bueno. */
function cabeceraEntra(raiz: HTMLElement): boolean {
    const cabecera = raiz.querySelector<HTMLElement>('.calendar-header');
    const boton = raiz.querySelector<HTMLElement>(`[${P}date-view-button]`);
    if (!cabecera || !boton || !cabecera.clientWidth) return true;
    return cabecera.scrollWidth <= cabecera.clientWidth && boton.scrollWidth <= boton.clientWidth;
}

function pintarVistas(raiz: HTMLElement, locale: string, rotulo: string, corto: string): void {
    const boton = raiz.querySelector<HTMLButtonElement>(`[${P}date-view-button]`);
    if (!boton) return;
    const vista = vistaDe(raiz);
    const cursor = cursorDe(raiz);
    const anios = aniosDe(raiz, cursor);
    const [desde, hasta] = [String(anios[0]), String(anios[anios.length - 1])];
    const anio = cursor.getFullYear();
    const dias = zonaDias(raiz)?.closest<HTMLElement>('.calendar-grid, .calendar-months');
    if (dias) dias.hidden = !!vista;
    for (const v of ['month', 'year'] as const) {
        const rejilla = rejillaDe(raiz, v);
        if (!rejilla) continue;
        rejilla.hidden = vista !== v;
        if (vista !== v) rejilla.replaceChildren();
    }

    const etiqueta = boton.querySelector(`[${P}date-view-label]`);
    // El rango de años se lee de izquierda a derecha también en RTL («2025–2027», no «2027–2025»).
    if (etiqueta) {
        if (vista === 'year') etiqueta.setAttribute('dir', 'ltr');
        else etiqueta.removeAttribute('dir');
    }
    // Con los días, el título va compacto y, si ni así entra en el ancho del calendario, en su forma corta; el nombre accesible siempre contiene lo que se ve.
    let visible = vista === 'month' ? String(anio) : vista === 'year' ? `${desde}–${hasta}` : rotulo;
    if (etiqueta && !vista && corto !== rotulo) {
        etiqueta.textContent = rotulo;
        if (!cabeceraEntra(raiz)) visible = corto;
    }
    if (etiqueta) etiqueta.textContent = visible;
    boton.setAttribute('aria-label', vista === 'month' ? textoDe(raiz, TEXTOS, 'chooseYear')(String(anio)) : vista === 'year' ? textoDe(raiz, TEXTOS, 'yearRange')(desde, hasta) : textoDe(raiz, TEXTOS, 'chooseMonthYear')(visible));
    boton.disabled = vista === 'year';

    const [atras, adelante] = [raiz.querySelector<HTMLButtonElement>(`[${P}date-prev]`), raiz.querySelector<HTMLButtonElement>(`[${P}date-next]`)];
    etiquetaDeFlecha(atras, vista === 'month' ? textoDe(raiz, TEXTOS, 'prevYear') : vista === 'year' ? textoDe(raiz, TEXTOS, 'prevYears') : null);
    etiquetaDeFlecha(adelante, vista === 'month' ? textoDe(raiz, TEXTOS, 'nextYear') : vista === 'year' ? textoDe(raiz, TEXTOS, 'nextYears') : null);
    if (atras) atras.disabled = !!vista && anio <= anios[0];
    if (adelante) adelante.disabled = !!vista && anio >= anios[anios.length - 1];
    if (vista) pintarCeldas(raiz, vista, locale, cursor, anios);
}

function pintarCeldas(raiz: HTMLElement, vista: Vista, locale: string, cursor: Date, anios: number[]): void {
    const rejilla = rejillaDe(raiz, vista);
    if (!rejilla) return;
    const elegida = fechaElegida(raiz);
    const hoy = new Date();
    const anio = cursor.getFullYear();
    const celdas = vista === 'month'
        ? monthOptions(anio, locale, leerFecha(raiz, 'min'), leerFecha(raiz, 'max')).map((o) => {
              const m = Number(o.value);
              return { valor: `${anio}-${dos(m + 1)}`, texto: o.label, nombre: `${o.label.toLocaleLowerCase(locale)}, ${monthYearName(new Date(anio, m, 1), locale)}`, bloqueada: o.disabled, elegida: elegida?.getFullYear() === anio && elegida.getMonth() === m, hoy: hoy.getFullYear() === anio && hoy.getMonth() === m, foco: m === cursor.getMonth() };
          })
        : anios.map((y) => ({ valor: String(y), texto: String(y), nombre: '', bloqueada: false, elegida: elegida?.getFullYear() === y, hoy: hoy.getFullYear() === y, foco: y === anio }));
    const columnas = vista === 'month' ? MONTH_COLS : YEAR_COLS;
    const filas: HTMLElement[] = [];
    for (let i = 0; i < celdas.length; i += columnas) {
        const fila = document.createElement('div');
        fila.className = claseDS('calendar-view-row');
        fila.setAttribute('role', 'row');
        for (const c of celdas.slice(i, i + columnas)) {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = claseDS('calendar-view-cell');
            b.setAttribute('role', 'gridcell');
            b.setAttribute(`${P}date-cell`, '');
            b.setAttribute(`${P}value`, c.valor);
            if (c.nombre) b.setAttribute('aria-label', c.nombre);
            b.setAttribute('aria-selected', String(c.elegida));
            if (c.hoy) b.setAttribute('aria-current', 'date');
            if (c.bloqueada) b.setAttribute('aria-disabled', 'true');
            b.classList.toggle('is-selected', c.elegida);
            b.classList.toggle('is-today', c.hoy);
            b.tabIndex = c.foco ? 0 : -1;
            b.textContent = c.texto;
            fila.appendChild(b);
        }
        filas.push(fila);
    }
    rejilla.setAttribute('aria-label', vista === 'month' ? textoDe(raiz, TEXTOS, 'monthGrid')(String(anio)) : textoDe(raiz, TEXTOS, 'yearGrid')(String(anios[0]), String(anios[anios.length - 1])));
    rejilla.replaceChildren(...filas);
}

const fechaElegida = (raiz: HTMLElement) => diaDe(raiz) ?? rangoDe(raiz)?.start ?? null;

/** Centra el año con el foco (siempre al abrir la grilla; después, sólo si quedó fuera de lo que se ve). Mueve la grilla, no la página. */
function centrarAnio(raiz: HTMLElement, siempre: boolean): void {
    const rejilla = rejillaDe(raiz, 'year');
    const celda = rejilla?.querySelector<HTMLElement>('[tabindex="0"]');
    if (!rejilla || !celda) return;
    const visible = celda.offsetTop >= rejilla.scrollTop && celda.offsetTop + celda.offsetHeight <= rejilla.scrollTop + rejilla.clientHeight;
    if (siempre || !visible) rejilla.scrollTop = celda.offsetTop - (rejilla.clientHeight - celda.offsetHeight) / 2;
}

function enfocarCelda(raiz: HTMLElement, centrar = false): void {
    celdaActiva(raiz)?.focus({ preventScroll: true });
    if (vistaDe(raiz) === 'year') centrarAnio(raiz, centrar);
}

function ponerCursor(raiz: HTMLElement, fecha: Date): void {
    raiz.setAttribute(`${P}cursor`, iso(fecha));
}

function abrirVista(raiz: HTMLElement, vista: Vista): void {
    if (vista === 'month') ponerCursor(raiz, vistaDe(raiz) ? cursorDe(raiz) : mesVisible(raiz));
    // Con varios meses la vista ocupa el tamaño que tenían los meses (mínimos por `--ts-calendar-w` y `--ts-calendar-h`), así el panel no se angosta.
    if (!vistaDe(raiz) && raiz.classList.contains('is-multi')) {
        const caja = raiz.getBoundingClientRect();
        setVars(raiz, { '--ts-calendar-w': `${caja.width}px`, '--ts-calendar-h': `${caja.height}px` });
    }
    raiz.setAttribute(`${P}view`, vista);
    pintar(raiz);
    enfocarCelda(raiz, true);
}

function cerrarVistas(raiz: HTMLElement): void {
    raiz.removeAttribute(`${P}view`);
    raiz.removeAttribute(`${P}cursor`);
    setVars(raiz, { '--ts-calendar-w': null, '--ts-calendar-h': null });
}

/** Escape sube un nivel: de años a meses y de meses a días. */
function subirNivel(raiz: HTMLElement): void {
    if (vistaDe(raiz) === 'year') {
        raiz.setAttribute(`${P}view`, 'month');
        pintar(raiz);
        enfocarCelda(raiz);
        return;
    }
    cerrarVistas(raiz);
    pintar(raiz);
    raiz.querySelector<HTMLElement>(`[${P}date-day][tabindex="0"]`)?.focus();
}

/** Mueve el año del cursor sin salirse de la lista. Con las flechas de la cabecera el foco se queda en ellas; con el teclado, en la grilla. */
function moverAnio(raiz: HTMLElement, delta: number, desdeGrilla: boolean): void {
    const cursor = cursorDe(raiz);
    const anios = aniosDe(raiz, cursor);
    const y = Math.min(anios[anios.length - 1], Math.max(anios[0], cursor.getFullYear() + delta));
    ponerCursor(raiz, new Date(y, cursor.getMonth(), 1));
    const titulo = raiz.querySelector<HTMLElement>(`[${P}date-title]`);
    if (titulo && vistaDe(raiz) === 'month') titulo.textContent = String(y);
    pintar(raiz);
    if (desdeGrilla) enfocarCelda(raiz);
    else if (vistaDe(raiz) === 'year') centrarAnio(raiz, false);
}

function elegirCelda(raiz: HTMLElement, celda: HTMLElement): void {
    if (bloqueado(celda)) return;
    const [a, m = 1] = (celda.getAttribute(`${P}value`) ?? '').split('-').map(Number);
    const [min, max] = [leerFecha(raiz, 'min'), leerFecha(raiz, 'max')];
    if (vistaDe(raiz) === 'year') {
        ponerCursor(raiz, clampMonth(new Date(a, cursorDe(raiz).getMonth(), 1), min, max));
        raiz.setAttribute(`${P}view`, 'month');
        pintar(raiz);
        enfocarCelda(raiz);
        return;
    }
    verMes(raiz, clampMonth(new Date(a, m - 1, 1), min, max), mesVisible(raiz));
    cerrarVistas(raiz);
    pintar(raiz);
    raiz.querySelector<HTMLElement>(`[${P}date-day][tabindex="0"]`)?.focus();
}

function teclaDeVista(raiz: HTMLElement, destino: Element, tecla: string): boolean {
    const vista = vistaDe(raiz);
    const celda = destino.closest<HTMLElement>(`[${P}date-cell]`);
    if (!vista || !celda) return false;
    if (tecla === 'Enter' || tecla === ' ') {
        elegirCelda(raiz, celda);
        return true;
    }
    const cursor = cursorDe(raiz);
    const rtl = esRtl(celda);
    if (tecla === 'PageUp' || tecla === 'PageDown') {
        moverAnio(raiz, (tecla === 'PageUp' ? -1 : 1) * (vista === 'month' ? 1 : YEAR_PAGE), true);
        return true;
    }
    if (vista === 'month') {
        const siguiente = moveCellKey(tecla, cursor.getMonth(), 12, MONTH_COLS, rtl);
        if (siguiente === null) return false;
        ponerCursor(raiz, new Date(cursor.getFullYear(), siguiente, 1));
    } else if (/^\d$/.test(tecla)) {
        const previo = ENTRADA.get(raiz);
        const ahora = Date.now();
        const texto = previo && ahora - previo.en <= 1000 ? previo.texto + tecla : tecla;
        ENTRADA.set(raiz, { texto, en: ahora });
        const y = typedYear(texto, aniosDe(raiz, cursor));
        if (y === null) return true;
        ponerCursor(raiz, new Date(y, cursor.getMonth(), 1));
    } else {
        const anios = aniosDe(raiz, cursor);
        const siguiente = moveCellKey(tecla, anios.indexOf(cursor.getFullYear()), anios.length, YEAR_COLS, rtl);
        if (siguiente === null) return false;
        ponerCursor(raiz, new Date(anios[siguiente], cursor.getMonth(), 1));
    }
    pintar(raiz);
    enfocarCelda(raiz);
    return true;
}

export function pintar(raiz: HTMLElement): void {
    const zona = zonaDias(raiz);
    if (!zona) return;

    const locale = raiz.getAttribute(`${P}locale`) ?? localeDe(raiz);
    const enRango = esRango(raiz);
    const rango = rangoDe(raiz);
    const seleccionada = diaDe(raiz);
    const ancla = leerFecha(raiz, 'anchor');
    const mes = leerFecha(raiz, 'month') ?? rango?.start ?? seleccionada ?? startOfDay(new Date());
    const cantidad = mesesDe(raiz);
    const varios = cantidad > 1;
    const meses = visibleMonthList(mes, cantidad);
    const enfocada = leerFecha(raiz, 'focused') ?? (varios ? focusInView(rango?.start ?? seleccionada ?? startOfDay(new Date()), mes, cantidad) : (rango?.start ?? seleccionada ?? enfocadaDeHoy(mes, cantidad)));
    const tramo = ancla ? orderRange(ancla, enfocada) : rango;
    const hoy = startOfDay(new Date());
    const semana0 = inicioSemana(raiz);
    const fuentes = fuentesDe(raiz);
    const marcas = parseMarks(raiz.getAttribute(`${P}day-marks`));

    const titulo = raiz.querySelector<HTMLElement>(`[${P}date-title]`);
    const rotulo = varios ? monthRangeLabel(meses[0], meses[cantidad - 1], locale) : monthYearLabel(mes, locale);
    if (titulo && !vistaDe(raiz)) titulo.textContent = rotulo;
    raiz.setAttribute('aria-label', rotulo);
    raiz.querySelector(`[role="grid"]:not([${P}date-view])`)?.setAttribute('aria-label', rotulo);

    anunciar(raiz);
    sincronizarAtajos(raiz);
    pintarVistas(raiz, locale, varios ? rotulo : monthYearCompact(mes, locale), varios ? rotulo : monthYearShort(mes, locale));
    pintarHora(raiz, locale);

    const cabecera = raiz.querySelector<HTMLElement>(`[${P}date-weekdays]`);
    if (cabecera && !cabecera.dataset.pintado) {
        cabecera.replaceChildren(...celdasDow(raiz, locale, semana0));
        cabecera.dataset.pintado = '1';
    }

    const filasDe = (mesDeLaGrilla: Date) =>
        buildMonthMatrix(mesDeLaGrilla, semana0).map((semana) => {
            const fila = document.createElement('div');
            fila.className = claseDS('calendar-week');
            fila.setAttribute('role', 'row');
            if (raiz.hasAttribute(`${P}week-numbers`)) {
                fila.appendChild(celdaSemana(raiz, semana, !varios || semana.some((d) => isSameMonth(d, mesDeLaGrilla))));
            }
            for (const dia of semana) {
                const deOtroMes = !isSameMonth(dia, mesDeLaGrilla);
                if (varios && deOtroMes) {
                    const vacia = document.createElement('span');
                    vacia.className = claseDS('calendar-day-empty');
                    vacia.setAttribute('role', 'gridcell');
                    fila.appendChild(vacia);
                    continue;
                }
                const b = document.createElement('button');
                b.type = 'button';
                b.className = claseDS('calendar-day');
                b.setAttribute('role', 'gridcell');
                b.setAttribute(`${P}date-day`, '');
                b.setAttribute(`${P}value`, iso(dia));
                b.textContent = String(dia.getDate());
                const delDia = marksOn(dia, marcas);
                b.setAttribute('aria-label', labelWithMarks(formatFull(dia, locale), delDia));
                if (delDia.length) {
                    b.title = marksText(delDia);
                    const punto = document.createElement('span');
                    punto.className = `${claseDS('calendar-day-mark')} variant-${delDia[0].variant ?? 'default'}`;
                    punto.setAttribute('aria-hidden', 'true');
                    b.append(punto);
                    b.classList.add('has-mark');
                }

                const bloqueada = isUnavailable(dia, fuentes);
                b.setAttribute('aria-disabled', String(bloqueada));
                b.classList.toggle('is-outside', deOtroMes);
                b.classList.toggle('is-today', isSameDay(dia, hoy));
                if (isSameDay(dia, hoy)) b.setAttribute('aria-current', 'date');
                else b.removeAttribute('aria-current');
                if (enRango) {
                    marcarRango(b, dia, tramo, !!ancla);
                } else {
                    b.classList.toggle('is-selected', isSameDay(dia, seleccionada));
                    b.setAttribute('aria-selected', String(isSameDay(dia, seleccionada)));
                }
                b.tabIndex = isSameDay(dia, enfocada) ? 0 : -1;
                if (isSameDay(dia, enfocada)) b.setAttribute(`${P}autofocus`, '');
                fila.appendChild(b);
            }
            return fila;
        });

    if (!varios) {
        zona.replaceChildren(...filasDe(mes));
        return;
    }
    zona.replaceChildren(
        ...meses.map((m) => {
            const bloque = document.createElement('div');
            bloque.className = claseDS('calendar-month');
            const nombre = monthYearLabel(m, locale);
            const titulo2 = document.createElement('span');
            titulo2.className = claseDS('calendar-month-title');
            titulo2.setAttribute('aria-hidden', 'true');
            titulo2.textContent = nombre;
            const rejilla = document.createElement('div');
            rejilla.className = claseDS('calendar-grid');
            rejilla.setAttribute('role', 'grid');
            rejilla.setAttribute('aria-label', nombre);
            rejilla.tabIndex = -1;
            if (raiz.hasAttribute(`${P}busy`)) rejilla.setAttribute('aria-busy', 'true');
            if (enRango) rejilla.setAttribute('aria-multiselectable', 'true');
            const dows = document.createElement('div');
            dows.className = claseDS('calendar-dow-row');
            dows.setAttribute('role', 'row');
            dows.append(...celdasDow(raiz, locale, semana0));
            rejilla.append(dows, ...filasDe(m));
            bloque.append(titulo2, rejilla);
            return bloque;
        }),
    );
}

function verMes(raiz: HTMLElement, nuevo: Date, anterior: Date): void {
    raiz.setAttribute(`${P}month`, iso(nuevo));
    const enfocada = leerFecha(raiz, 'focused') ?? rangoDe(raiz)?.start ?? diaDe(raiz) ?? enfocadaDeHoy(anterior, mesesDe(raiz));
    raiz.setAttribute(`${P}focused`, iso(focusInView(enfocada, nuevo, mesesDe(raiz))));
}

/** Un cambio del control segmentado del período (AM/PM): el DatePicker lo toma como cambio de hora. */
export function alCambiarSelector(e: Event): void {
    const control = e.target instanceof Element ? e.target : null;
    const raiz = control?.closest<HTMLElement>(`[${P}date-picker]`);
    if (!control || !raiz || control.getAttribute(`${P}date-time`) !== 'period') return;
    e.stopImmediatePropagation();
    cambiarHora(raiz, 'period', (e as CustomEvent<{ value: string | number }>).detail.value);
}

function irAlMes(raiz: HTMLElement, delta: number): void {
    const mes = leerFecha(raiz, 'month') ?? rangoDe(raiz)?.start ?? diaDe(raiz) ?? startOfDay(new Date());
    verMes(raiz, new Date(mes.getFullYear(), mes.getMonth() + delta, 1), mes);
    pintar(raiz);
}

function elegir(raiz: HTMLElement, dia: string): void {
    recordar(raiz);
    let valor = dia;
    if (esRango(raiz)) {
        const ancla = leerFecha(raiz, 'anchor');
        if (!ancla) {
            raiz.setAttribute(`${P}anchor`, dia);
            raiz.setAttribute(`${P}focused`, dia);
            repintarConFoco(raiz, dia);
            return;
        }
        valor = serializeRange(orderRange(ancla, desdeIso(dia)!));
    } else if (conHora(raiz)) {
        valor = conHoraVigente(raiz, desdeIso(dia)!);
    }
    confirmar(raiz, valor, dia);
}

function confirmar(raiz: HTMLElement, valor: string, dia: string): void {
    if (!avisar(raiz, detalle(raiz, valor))) return;
    raiz.removeAttribute(`${P}anchor`);
    raiz.setAttribute(`${P}value`, valor);
    raiz.setAttribute(`${P}focused`, dia);
    const enlazados = enlaces(raiz);
    const campo = raiz.querySelector<HTMLInputElement>(`[${P}date-input]`);
    if (campo) {
        campo.value = valor;
        campo.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (enlazados) {
        confirmarEnDisparador(raiz, valor, enlazados);
        sincronizarEnvio(raiz);
        sincronizarLimpiar(raiz);
        if (!conHora(raiz)) return;
    }
    repintarConFoco(raiz, dia);
}

function elegirAtajo(boton: Element): void {
    const raiz = boton.closest('[popover]')?.querySelector<HTMLElement>(`[${P}date-picker]`);
    if (!raiz || bloqueado(boton)) return;
    const v = resolvePresetAttr(boton.getAttribute(`${P}date-preset`), esRango(raiz), new Date(), inicioSemana(raiz));
    if (!v) return;
    recordar(raiz);
    const valor = v instanceof Date ? (conHora(raiz) ? conHoraVigente(raiz, v) : iso(v)) : serializeRange(v);
    confirmar(raiz, valor, conHora(raiz) ? iso(v as Date) : valor.split('/')[0]);
}

function repintarConFoco(raiz: HTMLElement, dia: string): void {
    const conFoco = !!zonaDias(raiz)?.contains(document.activeElement);
    pintar(raiz);
    if (conFoco) raiz.querySelector<HTMLElement>(`[${P}date-day][${P}value="${dia}"]`)?.focus();
}

function detalle(raiz: HTMLElement, valor: string): TsChangeDetail {
    const [inicio, fin = ''] = valor.split('/');
    return { component: 'date-picker', value: valor, ...(esRango(raiz) ? { start: inicio, end: fin } : {}) };
}

function enlaces(raiz: HTMLElement) {
    const panel = raiz.closest<HTMLElement>('[popover]');
    if (!panel?.id) return null;
    const disparador = (raiz.getRootNode() as Document | ShadowRoot).querySelector<HTMLElement>(
        `[popovertarget="${CSS.escape(panel.id)}"]`,
    );
    if (!disparador) return null;
    const ocultos: HTMLInputElement[] = [];
    for (let h = panel.parentElement?.nextElementSibling; h instanceof HTMLInputElement && h.hasAttribute(`${P}date-input`); h = h.nextElementSibling) {
        ocultos.push(h);
    }
    const fin = (h: HTMLInputElement) => h.getAttribute(`${P}date-input`) === 'end';
    return { panel, disparador, oculto: ocultos.find((h) => !fin(h)) ?? null, ocultoFin: ocultos.find(fin) ?? null };
}

function escribirOcultos(e: NonNullable<ReturnType<typeof enlaces>>, valor: string): void {
    const [inicio, fin = ''] = valor.split('/');
    if (e.oculto) e.oculto.value = inicio;
    if (e.ocultoFin) e.ocultoFin.value = fin;
}

function confirmarEnDisparador(raiz: HTMLElement, valor: string, e: NonNullable<ReturnType<typeof enlaces>>): void {
    const locale = raiz.getAttribute(`${P}locale`) ?? localeDe(raiz);
    const rango = parseRange(valor);
    const fecha = rango ? null : desdeIso(valor);
    if (fecha || rango) {
        const texto = rango ? formatDisplayRange(rango, locale) : conHora(raiz) ? formatDisplayDateTime(fecha!, locale, cicloDe(raiz)) : formatDisplay(fecha!, locale);
        const campo = e.disparador.querySelector(VALOR);
        if (campo) campo.textContent = texto;
        e.disparador.classList.remove('is-placeholder');
        if (e.disparador.hasAttribute('aria-label')) e.disparador.setAttribute('aria-label', texto);
    }
    escribirOcultos(e, valor);
    sincronizarTexto(raiz);
    if (conHora(raiz)) return;
    try {
        e.panel.hidePopover();
    } catch {
    }
    e.disparador.focus();
}

function camposDe(raiz: HTMLElement): HTMLInputElement[] {
    return [...(raiz.closest(DATEPICKER)?.querySelectorAll<HTMLInputElement>(`[${P}date-text]`) ?? [])];
}

function sincronizarTexto(raiz: HTMLElement): void {
    const [ini, fin] = camposDe(raiz);
    if (!ini) return;
    const locale = raiz.getAttribute(`${P}locale`) ?? localeDe(raiz);
    const r = rangoDe(raiz);
    const d = diaDe(raiz);
    ini.value = r ? formatInput(r.start, locale) : d ? (conHora(raiz) ? formatInputDateTime(d, locale, cicloDe(raiz)) : formatInput(d, locale)) : '';
    if (fin) fin.value = r ? formatInput(r.end, locale) : '';
}

function confirmarTexto(campo: HTMLInputElement): void {
    const raiz = campo.closest(DATEPICKER)?.querySelector<HTMLElement>(`[${P}date-picker]`);
    if (!raiz) return;
    const [ini, fin] = camposDe(raiz);
    const locale = raiz.getAttribute(`${P}locale`) ?? localeDe(raiz);
    const nuevo = fin ? resolveTypedRange(ini.value, fin.value, locale, fuentesDe(raiz)) : conHora(raiz) ? resolveTypedDateTime(ini.value, locale, fuentesDe(raiz)) : resolveTyped(ini.value, locale, fuentesDe(raiz));
    if (nuevo !== undefined) {
        const valor = !nuevo ? '' : nuevo instanceof Date ? (conHora(raiz) ? toIsoDateTime(nuevo) : iso(nuevo)) : serializeRange(nuevo);
        if (valor !== (raiz.getAttribute(`${P}value`) ?? '')) {
            recordar(raiz);
            if (avisar(raiz, detalle(raiz, valor))) {
                raiz.removeAttribute(`${P}anchor`);
                if (valor) {
                    raiz.setAttribute(`${P}value`, valor);
                    raiz.setAttribute(`${P}focused`, valor.split('/')[0]);
                } else {
                    raiz.removeAttribute(`${P}value`);
                    raiz.removeAttribute(`${P}focused`);
                }
                const e = enlaces(raiz);
                if (e) {
                    escribirOcultos(e, valor);
                    sincronizarEnvio(raiz);
                    sincronizarLimpiar(raiz);
                }
            }
        }
    }
    sincronizarTexto(raiz);
}

export function alDesenfocar(destino: Element, hacia: EventTarget | null): void {
    const parteHora = destino.getAttribute(`${P}date-time`);
    if (parteHora && destino instanceof HTMLInputElement) {
        const raiz = destino.closest<HTMLElement>(`[${P}date-picker]`);
        PENDIENTE.delete(destino);
        if (raiz && ESCRIBIENDO.delete(destino)) cambiarHora(raiz, parteHora, Number(destino.value));
        else if (raiz && BORRADA.delete(destino)) pintar(raiz);
        return;
    }
    if (!destino.hasAttribute(`${P}date-text`)) return;
    if (hacia instanceof Element && hacia.hasAttribute(`${P}date-text`) && hacia.closest(CAMPO) === destino.closest(CAMPO)) return;
    confirmarTexto(destino as HTMLInputElement);
}

/**
 * Marca el DatePicker como cargando o no: Spinner en el campo, `aria-busy` en el
 * disparador y en la grilla. No bloquea: el calendario sigue abriendo y eligiendo. La app lo llama al empezar y al terminar de traer datos.
 */
export function cargando(root: HTMLElement, loading: boolean): void {
    const e = enlaces(root);
    if (!e) return;
    root.toggleAttribute(`${P}busy`, loading);
    for (const el of [e.disparador, ...root.querySelectorAll('[role="grid"]'), ...camposDe(root)]) {
        if (loading) el?.setAttribute('aria-busy', 'true');
        else el?.removeAttribute('aria-busy');
    }
    e.disparador.classList.toggle('is-loading', loading);
    e.disparador.closest(CAMPO)?.classList.toggle('is-loading', loading);
    const giro = e.panel.parentElement?.querySelector<HTMLElement>(`[${P}date-spinner]`);
    if (giro) giro.hidden = !loading;
}

/**
 * Registra (o con `null`, quita) una función que dice qué días no están disponibles
 * (`true` = no disponible), además de min/max y de `data-ts-disabled-*`. Redibuja el mes si el calendario está abierto.
 */
export function deshabilitar(root: HTMLElement, fn: ((d: Date) => boolean) | null): void {
    if (fn) reglas.set(root, fn);
    else reglas.delete(root);
    redibujar(root);
}

export function redibujar(raiz: Element): void {
    if (raiz instanceof HTMLElement && raiz.hasAttribute(`${P}date-picker`) && visible(raiz)) pintar(raiz);
}

export function sincronizarEnvio(raiz: HTMLElement): void {
    const e = enlaces(raiz);
    if (!e) return;
    const deshabilitado = (e.disparador as HTMLButtonElement).disabled;
    sincronizarRequerido(raiz, deshabilitado);
    for (const h of [e.oculto, e.ocultoFin]) if (h && h.disabled !== deshabilitado) h.disabled = deshabilitado;
}

function sincronizarRequerido(raiz: HTMLElement, deshabilitado: boolean): void {
    const proxy = enlaces(raiz)?.disparador.nextElementSibling;
    if (!(proxy instanceof HTMLInputElement) || !proxy.hasAttribute(`${P}required-proxy`)) return;
    if (proxy.disabled !== deshabilitado) proxy.disabled = deshabilitado;
    proxy.value = proxy.defaultValue = raiz.getAttribute(`${P}value`) ?? '';
}

export function sincronizarLimpiar(raiz: HTMLElement): void {
    const e = enlaces(raiz);
    const boton = e?.panel.parentElement?.querySelector<HTMLElement>(`[${P}clear]`);
    if (!e || !boton) return;
    boton.hidden = !showClearButton(!!raiz.getAttribute(`${P}value`), (e.disparador as HTMLButtonElement).disabled, false);
}

export function limpiar(raiz: HTMLElement): void {
    const e = enlaces(raiz);
    if (!e || (e.disparador as HTMLButtonElement).disabled) return;
    recordar(raiz);
    if (!avisar(raiz, detalle(raiz, ''))) return;
    raiz.removeAttribute(`${P}value`);
    raiz.removeAttribute(`${P}focused`);
    raiz.removeAttribute(`${P}anchor`);
    escribirOcultos(e, '');
    e.oculto?.dispatchEvent(new Event('change', { bubbles: true }));
    const campo = e.disparador.querySelector<HTMLElement>(VALOR);
    const placeholder = campo?.getAttribute(`${P}placeholder`) ?? '';
    if (campo) {
        campo.textContent = placeholder;
        e.disparador.classList.add('is-placeholder');
        if (e.disparador.hasAttribute('aria-label')) e.disparador.setAttribute('aria-label', placeholder);
    }
    sincronizarTexto(raiz);
    try {
        e.panel.hidePopover();
    } catch {
    }
    (camposDe(raiz)[0] ?? e.disparador).focus();
    sincronizarEnvio(raiz);
    sincronizarLimpiar(raiz);
}

export function visible(raiz: HTMLElement): boolean {
    const panel = raiz.closest('[popover]');
    if (!panel) return true;
    try {
        return panel.matches(':popover-open');
    } catch {
        return false;
    }
}

export function alAlternarPopover(panel: HTMLElement, disparador: HTMLElement | null, abierto: boolean): boolean {
    const raiz = panel.querySelector<HTMLElement>(`[${P}date-picker]`);
    if (!raiz) return false;
    if (disparador?.hasAttribute('aria-expanded')) disparador.setAttribute('aria-expanded', String(abierto));
    if (disparador?.matches(DISPARADOR)) disparador.classList.toggle('is-open', abierto);
    disparador?.closest(CAMPO)?.classList.toggle('is-open', abierto);
    raiz.removeAttribute(`${P}anchor`);
    const habiaVista = !!vistaDe(raiz);
    cerrarVistas(raiz);
    // La vista se restablece al cerrar y no al abrir: así el primer cuadro después de abrir ya es el de los días.
    if (habiaVista && !abierto) pintar(raiz);
    if (abierto) {
        raiz.removeAttribute(`${P}month`);
        raiz.removeAttribute(`${P}focused`);
        pintar(raiz);
    } else {
        zonaDias(raiz)?.replaceChildren();
        anunciar(raiz);
    }
    return true;
}

export function alHacerClick(destino: Element, evento?: Event): boolean {
    const atajo = destino.closest(`[${P}date-preset]`);
    if (atajo) {
        elegirAtajo(atajo);
        return true;
    }
    const raiz = destino.closest<HTMLElement>(`[${P}date-picker]`);
    if (!raiz) return false;

    const campoHora = destino.closest('.calendar-time-field');
    if (campoHora && !(destino instanceof HTMLInputElement)) {
        // Un clic en cualquier punto de la caja (el borde, el «:») enfoca la parte más cercana.
        const x = evento instanceof MouseEvent ? evento.clientX : 0;
        const centro = (i: HTMLInputElement) => i.getBoundingClientRect().left + i.offsetWidth / 2;
        [...campoHora.querySelectorAll<HTMLInputElement>('input:not(:disabled)')].sort((a, b) => Math.abs(x - centro(a)) - Math.abs(x - centro(b)))[0]?.focus();
        return true;
    }
    const vista = vistaDe(raiz);
    if (destino.closest(`[${P}date-view-button]`)) {
        if (vista !== 'year') abrirVista(raiz, vista ? 'year' : 'month');
        return true;
    }
    for (const [gancho, sentido] of [['prev', -1], ['next', 1]] as const) {
        if (!destino.closest(`[${P}date-${gancho}]`)) continue;
        if (vista) moverAnio(raiz, sentido * (vista === 'month' ? 1 : YEAR_PAGE), false);
        else irAlMes(raiz, sentido);
        return true;
    }
    const celda = destino.closest<HTMLElement>(`[${P}date-cell]`);
    if (celda) {
        elegirCelda(raiz, celda);
        return true;
    }
    if (destino instanceof HTMLInputElement && destino.hasAttribute(`${P}date-time`)) {
        destino.select();
        return true;
    }
    const dia = destino.closest<HTMLElement>(`[${P}date-day]`);
    if (dia && !bloqueado(dia)) {
        elegir(raiz, dia.getAttribute(`${P}value`) ?? '');
        return true;
    }
    return false;
}

export function alPresionarTecla(destino: Element, tecla: string, mayus = false): boolean {
    if (tecla === 'Enter' && destino.hasAttribute(`${P}date-text`)) {
        confirmarTexto(destino as HTMLInputElement);
        return false;
    }
    const raiz = destino.closest<HTMLElement>(`[${P}date-picker]`);
    if (!raiz) return false;
    if (destino instanceof HTMLInputElement && destino.hasAttribute(`${P}date-time`)) return teclaDeHora(raiz, destino, tecla);
    if (tecla === 'Escape' && vistaDe(raiz)) {
        subirNivel(raiz);
        return true;
    }
    if (vistaDe(raiz) && teclaDeVista(raiz, destino, tecla)) return true;
    const dia = destino.closest<HTMLElement>(`[${P}date-day]`);
    if (!dia) return false;

    if (tecla === 'Enter' || tecla === ' ') {
        if (!bloqueado(dia)) elegir(raiz, dia.getAttribute(`${P}value`) ?? '');
        return true;
    }

    const actual = desdeIso(dia.getAttribute(`${P}value`));
    if (!actual) return false;
    const siguiente = moveFocusByKey(tecla, actual, inicioSemana(raiz), esRtl(dia), mayus);
    if (!siguiente) return false;

    raiz.setAttribute(`${P}focused`, iso(siguiente));
    const mes = leerFecha(raiz, 'month') ?? actual;
    const vista = displayForFocus(mes, siguiente, mesesDe(raiz));
    if (vista !== mes) raiz.setAttribute(`${P}month`, iso(vista));
    pintar(raiz);
    raiz.querySelector<HTMLElement>(`[${P}date-day][${P}value="${iso(siguiente)}"]`)?.focus();
    return true;
}

const PENDIENTE = new WeakMap<HTMLInputElement, string>();
const ESCRIBIENDO = new WeakSet<HTMLInputElement>();
const BORRADA = new WeakSet<HTMLInputElement>();

/** Flechas, Inicio y Fin cambian el valor de la parte; izquierda y derecha pasan a la otra parte. */
/** `valor` más `delta` dentro de `r`, dando la vuelta en los bordes (23 + 1 = 0; 0 − 1 = 23). */
const vuelta = (valor: number, delta: number, r: { min: number; max: number }) => {
    const n = r.max - r.min + 1;
    return ((((valor - r.min + delta) % n) + n) % n) + r.min;
};

function teclaDeHora(raiz: HTMLElement, input: HTMLInputElement, tecla: string): boolean {
    const parte = input.getAttribute(`${P}date-time`)!;
    const r = rangoHora(parte, cicloDe(raiz));
    const actual = Number(input.getAttribute('aria-valuenow'));
    // Arriba en el máximo da la vuelta al mínimo y Abajo en el mínimo al máximo, como el `<input type="time">` nativo; con la parte borrada, Arriba va al mínimo y Abajo al máximo.
    const base = BORRADA.has(input) ? (tecla === 'ArrowUp' ? r.max : r.min) : actual;
    // RePág y AvPág (APG del spinbutton): una hora en las horas y diez minutos en los minutos, con la misma vuelta.
    const paso = parte === 'hour' ? 1 : 10;
    const saltos: Record<string, number> = { ArrowUp: vuelta(base, 1, r), ArrowDown: vuelta(base, -1, r), PageUp: vuelta(base, paso, r), PageDown: vuelta(base, -paso, r), Home: r.min, End: r.max };
    const otra = (p: string) => raiz.querySelector<HTMLInputElement>(`input[${P}date-time="${p}"]`);
    if (tecla in saltos) {
        PENDIENTE.delete(input);
        ESCRIBIENDO.delete(input);
        BORRADA.delete(input);
        cambiarHora(raiz, parte, Math.min(r.max, Math.max(r.min, saltos[tecla])));
    } else if (tecla === 'ArrowRight' && parte === 'hour') otra('minute')?.focus();
    else if (tecla === 'ArrowLeft' && parte === 'minute') otra('hour')?.focus();
    else if (tecla === 'Backspace' || tecla === 'Delete') {
        // Borra la parte enfocada: queda vacía hasta que se escriba otra cosa o se salga del campo (que la restituye).
        PENDIENTE.delete(input);
        ESCRIBIENDO.delete(input);
        BORRADA.add(input);
        input.value = '';
        input.removeAttribute('aria-valuenow');
        input.removeAttribute('aria-valuetext');
    }
    else return false;
    return true;
}

/** Aplica lo escrito en una parte de la hora: los dígitos la arman y avanzan solos; «a» y «p» eligen el período; lo demás no entra. */
function aplicarDato(raiz: HTMLElement, input: HTMLInputElement, dato: string): void {
    const parte = input.getAttribute(`${P}date-time`)!;
    const ciclo = cicloDe(raiz);
    if (/^\d$/.test(dato)) {
        const r = rangoHora(parte, ciclo);
        BORRADA.delete(input);
        const nuevo = typeDigit(PENDIENTE.get(input) ?? '', dato, r.min, r.max);
        PENDIENTE.set(input, nuevo.pending);
        const locale = raiz.getAttribute(`${P}locale`) ?? localeDe(raiz);
        const periodos = dayPeriodLabels(locale);
        ponerValorHora(input, parte, nuevo.value, ciclo, to12Hour(diaDe(raiz)?.getHours() ?? 0).pm ? periodos.pm : periodos.am, locale);
        ESCRIBIENDO.add(input);
        if (!nuevo.done) return;
        ESCRIBIENDO.delete(input);
        cambiarHora(raiz, parte, nuevo.value);
        if (parte === 'hour') raiz.querySelector<HTMLInputElement>(`input[${P}date-time="minute"]`)?.focus();
    } else if (ciclo === 12 && /^[ap]$/i.test(dato)) {
        cambiarHora(raiz, 'period', dato.toLowerCase() === 'p' ? 'pm' : 'am');
    }
}

/** Una hora entera pegada en una parte («14:30», «2:30 PM») se reparte entre las horas, los minutos y el período. */
function pegarHora(raiz: HTMLElement, input: HTMLInputElement, texto: string): void {
    const d = diaDe(raiz);
    const hora = d ? resolvePastedTime(texto, cicloDe(raiz), to12Hour(d.getHours()).pm) : null;
    if (!hora) return;
    PENDIENTE.delete(input);
    ESCRIBIENDO.delete(input);
    BORRADA.delete(input);
    cambiarHora(raiz, 'time', hora.hours * 60 + hora.minutes);
}

/** Lo escrito en una parte de la hora (no entra al campo: la parte se arma sola). */
export function alAntesDeEscribir(e: InputEvent): void {
    const input = e.target instanceof HTMLInputElement && e.target.hasAttribute(`${P}date-time`) ? e.target : null;
    const raiz = input?.closest<HTMLElement>(`[${P}date-picker]`);
    if (!input || !raiz) return;
    // Los teclados con composición (Android) mandan `insertCompositionText`, que no se puede cancelar: lo cubre `alEntrarHora`.
    if (e.inputType === 'insertCompositionText') return;
    e.preventDefault();
    if (e.inputType === 'insertFromPaste') pegarHora(raiz, input, e.data ?? e.dataTransfer?.getData('text') ?? '');
    else aplicarDato(raiz, input, e.inputType === 'insertText' ? (e.data ?? '') : '');
}

/** Respaldo de los teclados con composición: lo que quedó en el campo termina en lo último que se tipeó; se aplica y se reescribe el valor. */
export function alEntrarHora(e: InputEvent): void {
    const input = e.target instanceof HTMLInputElement && e.target.hasAttribute(`${P}date-time`) ? e.target : null;
    const raiz = input?.closest<HTMLElement>(`[${P}date-picker]`);
    if (!input || !raiz || e.inputType !== 'insertCompositionText') return;
    const dato = input.value.slice(-1);
    input.value = dos(Number(input.getAttribute('aria-valuenow')));
    aplicarDato(raiz, input, dato);
}

/** Al entrar a una parte de la hora queda seleccionada entera: lo que se escribe la reemplaza. */
export function alEnfocar(destino: Element): void {
    if (!(destino instanceof HTMLInputElement) || !destino.hasAttribute(`${P}date-time`)) return;
    PENDIENTE.delete(destino);
    destino.select();
}

const iniciales = new WeakMap<HTMLElement, { valor: string | null; texto: string | null; etiqueta: string | null; vacio: boolean }>();

const SIGLAS = { day: 'dd', month: 'mm', year: 'aaaa' };

export function fijarAnchos(root: Document | HTMLElement): void {
    for (const campo of root.querySelectorAll<HTMLElement>(CAMPO)) {
        const raiz = campo.closest(DATEPICKER)?.querySelector<HTMLElement>(`[${P}locale]`);
        const locale = raiz?.getAttribute(`${P}locale`) ?? localeDe(campo);
        setVars(campo, { '--ts-date-ch': (raiz && conHora(raiz) ? dateTimePattern(locale, SIGLAS, cicloDe(raiz)) : datePattern(locale, SIGLAS)).length });
    }
}

export function recordar(raiz: HTMLElement): void {
    if (iniciales.has(raiz)) return;
    const e = enlaces(raiz);
    iniciales.set(raiz, {
        valor: raiz.getAttribute(`${P}value`),
        texto: e?.disparador.querySelector(VALOR)?.textContent ?? null,
        etiqueta: e?.disparador.getAttribute('aria-label') ?? null,
        vacio: !!e?.disparador.classList.contains('is-placeholder'),
    });
}

function restablecer(raiz: HTMLElement): void {
    const ini = iniciales.get(raiz);
    const e = enlaces(raiz);
    if (!ini || !e) return;
    if (ini.valor) {
        raiz.setAttribute(`${P}value`, ini.valor);
    } else {
        raiz.removeAttribute(`${P}value`);
    }
    raiz.removeAttribute(`${P}focused`);
    raiz.removeAttribute(`${P}month`);
    raiz.removeAttribute(`${P}anchor`);
    cerrarVistas(raiz);
    const campo = e.disparador.querySelector(VALOR);
    if (campo && ini.texto !== null) campo.textContent = ini.texto;
    e.disparador.classList.toggle('is-placeholder', ini.vacio);
    if (ini.etiqueta !== null) e.disparador.setAttribute('aria-label', ini.etiqueta);
    escribirOcultos(e, ini.valor ?? '');
    sincronizarTexto(raiz);
    try {
        e.panel.hidePopover();
    } catch {
    }
    if (visible(raiz)) pintar(raiz);
    sincronizarEnvio(raiz);
    sincronizarLimpiar(raiz);
}

export function alRestablecer(e: Event): void {
    const form = e.target as Element;
    setTimeout(() => {
        if (e.defaultPrevented) return;
        for (const raiz of form.querySelectorAll<HTMLElement>(`[${P}date-picker]`)) restablecer(raiz);
    }, 0);
}

export const ficha = {
    alAlternarPopover,
    alAntesDeEscribir,
    alEntrarHora,
    alApuntar,
    alCambiarSelector,
    alDesenfocar,
    alEnfocar,
    alHacerClick,
    alPresionarTecla,
    alRestablecer,
    fijarAnchos,
    limpiar,
    pintar,
    recordar,
    redibujar,
    sincronizarEnvio,
    sincronizarLimpiar,
    visible,
};
