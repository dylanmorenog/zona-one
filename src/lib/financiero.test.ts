// Comisión de retiros con comisión en transferencia.
// Correr con: npm test

import { test } from "node:test";
import assert from "node:assert/strict";
import { calcularComision, calcularDesdeTotal, totalTransferido } from "./financiero";

// total transferido → [efectivo que se entrega, comisión]
const CASOS: [number, number, number][] = [
  [300, 280, 20],
  [600, 580, 20],
  [1_020, 1_000, 20],
  [1_025, 985, 40],
  [1_065, 1_025, 40],
  [1_140, 1_100, 40],
  [2_040, 2_000, 40],
  [2_050, 1_990, 60],
  [2_060, 2_000, 60],
  [2_600, 2_540, 60],
  [3_060, 3_000, 60],
  [5_000, 4_900, 100],
  [19_000, 18_620, 380],
];

for (const [total, retiro, comision] of CASOS) {
  test(`$${total.toLocaleString("en-US")} → $${retiro.toLocaleString("en-US")} + $${comision}`, () => {
    assert.deepEqual(calcularDesdeTotal(total), { retiro, comision });
    assert.equal(totalTransferido(retiro, comision), total);
  });
}

test("efectivo + comisión siempre suma el total transferido, en pesos y con centavos", () => {
  for (let total = 1; total <= 25_000; total++) {
    const { retiro, comision } = calcularDesdeTotal(total);
    assert.equal(retiro + comision, total, String(total));
    assert.equal(comision, Math.ceil(total / 1020) * 20, String(total));
  }
  assert.deepEqual(calcularDesdeTotal(1_025.3), { retiro: 985.3, comision: 40 });
});

test("sin total válido no hay retiro ni comisión", () => {
  for (const malo of [0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.deepEqual(calcularDesdeTotal(malo), { retiro: 0, comision: 0 });
  }
});

// Al confirmar un retiro pendiente se conoce el retiro, no el total: se cobra $20 por cada
// $1,000 iniciado (calcularComision). Esta prueba demuestra que el total resultante, pasado
// por la fórmula nueva, da exactamente el mismo retiro y la misma comisión.
test("retiro + $20 por cada $1,000 iniciado es un total que la fórmula reparte igual", () => {
  for (let retiro = 1; retiro <= 25_000; retiro++) {
    const comision = calcularComision(retiro);
    assert.deepEqual(calcularDesdeTotal(retiro + comision), { retiro, comision }, String(retiro));
  }
});
