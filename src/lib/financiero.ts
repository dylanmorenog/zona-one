// $20 de comisión por cada $1,000 iniciado
export function calcularComision(monto: number): number {
  return Math.ceil(monto / 1000) * 20;
}

export function fmt(monto: number): string {
  return monto.toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// ─── Efectos por operación ────────────────────────────────────────────────────
//
// RETIRO + comisión en efectivo:
//   Cliente transfiere $1,000 → tarjeta +$1,000
//   Empleada da $1,000 cash   → efectivo -$1,000
//   Cliente paga $20 aparte   → caja_chica +$20
//
// RETIRO + comisión en transferencia:
//   Cliente transfiere $1,020 → tarjeta +$1,020
//   Empleada da $1,000 cash   → efectivo -$1,000
//   $20 de tarjeta pasan a caja chica (se descuentan del efectivo) → efectivo -$20, caja_chica +$20
//   Total efectivo: -$1,020
//
// DEPÓSITO + comisión en efectivo:
//   Cliente da $1,000 cash    → efectivo +$1,000
//   Dueño transfiere $1,000   → tarjeta -$1,000
//   Cliente paga $20 aparte   → caja_chica +$20  (no afecta efectivo operativo)
//
// DEPÓSITO + comisión descontada:
//   Cliente da $1,000 cash    → efectivo +$1,000
//   Dueño transfiere $980     → tarjeta -$980
//   $20 de diferencia pasan a caja chica → efectivo -$20, caja_chica +$20
//   Total efectivo: +$980

export function efectivoEfecto(
  tipo: string,
  estado: string,
  tipoComision: string,
  monto: number,
  comision: number,
  comisionTransferencia = 0
): number {
  if (estado !== "COMPLETADO") return 0;
  if (tipo === "RETIRO") {
    if (tipoComision === "EFECTIVO") return -monto;
    // MIXTA: baja monto + la parte de comisión que vino en transferencia
    if (tipoComision === "MIXTA") return -(monto + comisionTransferencia);
    // TRANSFERENCIA: baja monto + comisión completa
    return -(monto + comision);
  }
  if (tipo === "DEPOSITO") {
    return tipoComision === "EFECTIVO" ? monto : monto - comision;
  }
  return 0;
}

export function tarjetaEfecto(
  tipo: string,
  estado: string,
  tipoComision: string,
  monto: number,
  comision: number,
  comisionTransferencia = 0
): number {
  if (estado === "CANCELADO") return 0;
  if (tipo === "RETIRO") {
    if (tipoComision === "TRANSFERENCIA") return monto + comision;
    // MIXTA: cliente transfirió monto + solo la parte de comisión en transferencia
    if (tipoComision === "MIXTA") return monto + comisionTransferencia;
    return monto; // EFECTIVO
  }
  if (tipo === "DEPOSITO" && estado === "COMPLETADO") {
    return tipoComision === "DESCONTADA" ? -(monto - comision) : -monto;
  }
  return 0;
}

// Retiro con comisión en transferencia: el cliente transfiere un total y se le da en
// efectivo el total menos la comisión.
//   bloques  = total ÷ 1,020, redondeado hacia arriba
//   comisión = bloques × $20
//   retiro   = total − comisión
// Ejemplos: $1,020 → $1,000 + $20 · $1,025 → $985 + $40 · $2,050 → $1,990 + $60.
//
// El servidor calcula con esta misma función a partir del total (registrarMovimiento):
// del retiro solo no se puede recuperar el total ($1,020 y $1,040 dejan los dos $1,000).
export const BLOQUE_TRANSFERENCIA = 1020;
export const COMISION_POR_BLOQUE = 20;

export function calcularDesdeTotal(total: number): {
  retiro: number;
  comision: number;
} {
  if (!Number.isFinite(total) || total <= 0) return { retiro: 0, comision: 0 };
  const bloques = Math.ceil(total / BLOQUE_TRANSFERENCIA);
  const comision = bloques * COMISION_POR_BLOQUE;
  // Redondeo a centavos: con decimales, la resta en punto flotante deja colas (985.2999…).
  const retiro = Math.round((total - comision) * 100) / 100;
  return { retiro, comision };
}

// Lo que transfirió el cliente en un retiro con comisión en transferencia ya guardado.
export function totalTransferido(monto: number, comision: number): number {
  return Math.round((monto + comision) * 100) / 100;
}

// La caja chica solo crece cuando la operación está COMPLETADA
export function cajaChicaEfecto(estado: string, comision: number): number {
  return estado === "COMPLETADO" ? comision : 0;
}

// Cuánto efectivo necesita salir de caja para registrar/confirmar un retiro
export function efectivoNecesarioRetiro(
  tipoComision: string,
  monto: number,
  comision: number,
  comisionTransferencia = 0
): number {
  if (tipoComision === "TRANSFERENCIA") return monto + comision;
  if (tipoComision === "MIXTA") return monto + comisionTransferencia;
  return monto; // EFECTIVO
}
