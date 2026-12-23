// Zona horaria del negocio. Todo lo que dependa de la fecha (qué es "hoy", los permisos
// del día, las horas que se muestran) se calcula en esta zona, sin importar la del
// dispositivo ni la del servidor (Railway corre en UTC). Este archivo no importa nada del
// servidor: también lo usan los componentes del navegador.
export const TZ = "America/Mexico_City";

type Fecha = Date | string | number;

// "YYYY-MM-DD" de ese instante en México (hoy, si no se pasa nada).
export function fechaMexico(instante: Fecha = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(instante));
}

// ¿Ese instante cae en el mismo día de México que `ahora`?
export function esHoyMexico(instante: Fecha, ahora: Fecha = new Date()): boolean {
  return fechaMexico(instante) === fechaMexico(ahora);
}

// "14:05": la hora de México de ese instante, para listas e historial.
export function horaMexico(instante: Fecha): string {
  return new Date(instante).toLocaleTimeString("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
}

// Fecha con nombre ("martes, 23 de diciembre") en México. Las opciones son las de
// toLocaleDateString; la zona siempre es la del negocio.
export function fechaTextoMexico(instante: Fecha, opciones: Intl.DateTimeFormatOptions): string {
  return new Date(instante).toLocaleDateString("es-MX", { ...opciones, timeZone: TZ });
}

// Suma días a una fecha "YYYY-MM-DD" sin pasar por la zona del dispositivo.
export function sumarDias(fechaStr: string, dias: number): string {
  const [y, m, d] = fechaStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + dias)).toISOString().slice(0, 10);
}

function utcOffsetHoras(y: number, m: number, d: number): number {
  // Computa el offset UTC dinámicamente (maneja DST automáticamente)
  // Sondea a mediodía UTC del día dado y ve qué hora es en México
  const probe = new Date(Date.UTC(y, m - 1, d, 12));
  const mxHour = parseInt(
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hour12: false }).format(probe)
  );
  return 12 - mxHour; // 5 durante CDT (verano), 6 durante CST (invierno)
}

/**
 * Retorna límites del DÍA ACTUAL en zona horaria México.
 *
 * - fechaDate : Date en UTC midnight del día México → para campos @db.Date
 * - inicio    : DateTime UTC = medianoche México     → para campos TIMESTAMP (gte)
 * - fin       : DateTime UTC = medianoche México +1d → para campos TIMESTAMP (lt)
 * - mexStr    : "YYYY-MM-DD" en zona México
 */
export function getMexicoDia() {
  const ahora = new Date();
  const mexStr = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(ahora);
  const [y, m, d] = mexStr.split("-").map(Number);
  const off = utcOffsetHoras(y, m, d);

  return {
    fechaDate: new Date(Date.UTC(y, m - 1, d)),
    inicio:    new Date(Date.UTC(y, m - 1, d,     off, 0, 0)),
    fin:       new Date(Date.UTC(y, m - 1, d + 1, off, 0, 0)),
    mexStr,
    y, m, d,
  };
}

/**
 * Retorna límites de un día ESPECÍFICO dado como "YYYY-MM-DD" (fecha México).
 * Úsalo para consultas históricas.
 */
export function getMexicoRango(fechaStr: string) {
  const [y, m, d] = fechaStr.split("-").map(Number);
  const off = utcOffsetHoras(y, m, d);

  return {
    fechaDate: new Date(Date.UTC(y, m - 1, d)),
    inicio:    new Date(Date.UTC(y, m - 1, d,     off, 0, 0)),
    fin:       new Date(Date.UTC(y, m - 1, d + 1, off, 0, 0)),
  };
}
