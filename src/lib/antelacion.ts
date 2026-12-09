// Horas mínimas entre el momento de reservar y la entrega del coche.
// IMPORTANTE: mantener igual que alcvaletparking-hono/src/utils/bookingRules.ts
// (la API es la que bloquea de verdad; esto es para guiar al cliente en el formulario).
export const ANTELACION_MINIMA_HORAS = 10;
const ANTELACION_MS = ANTELACION_MINIMA_HORAS * 3600000;

// Todo se calcula en hora de Madrid, esté donde esté el cliente.
// Se usa formatToParts en vez de new Date(toLocaleString(...)): parsear ese texto
// depende del navegador (Safari/iOS puede devolver Invalid Date y bloquear todas las reservas).
const formatoMadrid = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Madrid",
  hourCycle: "h23",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit",
});

type Partes = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function partesMadrid(instanteMs: number): Partes {
  const p: Record<string, number> = {};
  for (const { type, value } of formatoMadrid.formatToParts(new Date(instanteMs))) p[type] = Number(value);
  return p as Partes;
}

// Diferencia (ms) entre la hora de Madrid y UTC en un instante (+1h invierno, +2h verano)
function offsetMadridMs(instanteMs: number): number {
  const p = partesMadrid(instanteMs);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instanteMs / 1000) * 1000;
}

// Instante real (ms desde epoch) de una fecha "YYYY-MM-DD" + hora "HH:MM" en hora de Madrid
export function instanteMadrid(fecha: string, hora: string): number {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  const pared = Date.UTC(y, m - 1, d, hh, mm);
  if (Number.isNaN(pared)) return NaN;
  // Dos pasadas para acertar el offset en los días de cambio de hora
  return pared - offsetMadridMs(pared - offsetMadridMs(pared));
}

// true si la entrega está al menos a ANTELACION_MINIMA_HORAS de ahora
export function cumpleAntelacion(fecha: string, hora: string, ahoraMs: number = Date.now()): boolean {
  const entrega = instanteMadrid(fecha, hora);
  if (Number.isNaN(entrega)) return false;
  return entrega - ahoraMs >= ANTELACION_MS;
}

// Primera entrega posible (hora de Madrid), redondeada hacia arriba de 5 en 5 min (como el selector de hora).
// Ej: reservando a las 23:52 -> { fecha: mañana, hora: "07:55" }
export function primeraEntradaPosible(ahoraMs: number = Date.now()): { fecha: string; hora: string } {
  const minimo = ahoraMs + ANTELACION_MS;
  const p = partesMadrid(minimo);
  const minutosExtra = Math.ceil((p.minute + 1) / 5) * 5 - p.minute;
  const redondeado = minimo - (p.second * 1000 + (minimo % 1000)) + minutosExtra * 60000;
  const r = partesMadrid(redondeado);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    fecha: `${r.year}-${pad(r.month)}-${pad(r.day)}`,
    hora: `${pad(r.hour)}:${pad(r.minute)}`,
  };
}
