// Horas mínimas entre el momento de reservar y la entrega del coche.
// IMPORTANTE: mantener igual que alcvaletparking-hono/src/utils/bookingRules.ts
// (la API es la que bloquea de verdad; esto es para guiar al cliente en el formulario).
export const ANTELACION_MINIMA_HORAS = 8;
const ANTELACION_MS = ANTELACION_MINIMA_HORAS * 3600000;

// "Ahora" en hora de Madrid (el cliente puede estar reservando desde otro país)
function ahoraMadrid(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
}

// true si la entrega (fecha "YYYY-MM-DD" + hora "HH:MM") está al menos a ANTELACION_MINIMA_HORAS de ahora
export function cumpleAntelacion(fecha: string, hora: string): boolean {
  return new Date(`${fecha}T${hora}`).getTime() - ahoraMadrid().getTime() >= ANTELACION_MS;
}

// Primera entrega posible, redondeada hacia arriba de 5 en 5 min (como el selector de hora).
// Ej: reservando a las 23:52 -> { fecha: mañana, hora: "07:55" }
export function primeraEntradaPosible(): { fecha: string; hora: string } {
  const d = new Date(ahoraMadrid().getTime() + ANTELACION_MS);
  d.setMinutes(Math.ceil((d.getMinutes() + 1) / 5) * 5, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return {
    fecha: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    hora: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}
