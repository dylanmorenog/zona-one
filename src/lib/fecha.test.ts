// Fechas en la zona del negocio (America/Mexico_City), sin importar la del dispositivo.
// npm test corre estas pruebas con el reloj del proceso en tres zonas distintas.

import { test } from "node:test";
import assert from "node:assert/strict";
import { esHoyMexico, fechaMexico, fechaTextoMexico, getMexicoRango, horaMexico, sumarDias } from "./fecha";

// México está en UTC−6 todo el año (sin horario de verano desde 2022).
const NOCHE_MEXICO = "2026-12-23T05:30:00Z"; // martes 22 a las 23:30 en México; miércoles 23 en Madrid y Tokio

test("«hoy» es el día de México aunque el dispositivo ya esté en el día siguiente", () => {
  assert.equal(fechaMexico(NOCHE_MEXICO), "2026-12-22");
  assert.equal(fechaMexico("2026-12-23T06:00:00Z"), "2026-12-23"); // medianoche en México
});

test("una operación de las 23:30 sigue siendo de hoy para editar o cancelar", () => {
  const operacion = "2026-12-23T05:30:00Z"; // 23:30 del 22 en México
  assert.equal(esHoyMexico(operacion, "2026-12-23T05:45:00Z"), true); // 23:45 del 22
  assert.equal(esHoyMexico(operacion, "2026-12-23T06:00:00Z"), false); // ya es el 23
  // Por la mañana en México (de tarde en Europa) las operaciones del día siguen siendo de hoy.
  assert.equal(esHoyMexico("2026-12-22T15:00:00Z", "2026-12-22T22:00:00Z"), true);
});

// Mismo formato que ya mostraba la app (es-MX, 12 horas: "11:30 p.m."); solo cambia la zona.
// \s porque el navegador puede separar con un espacio angosto.
test("las horas del historial salen en hora de México", () => {
  assert.match(horaMexico(NOCHE_MEXICO), /^11:30\sp\.\s?m\.$/);
  assert.match(horaMexico("2026-12-22T15:05:00Z"), /^09:05\sa\.\s?m\.$/);
});

test("la fecha con nombre es la de México", () => {
  assert.equal(fechaTextoMexico(NOCHE_MEXICO, { weekday: "long", day: "numeric", month: "long" }), "martes, 22 de diciembre");
});

test("sumar días no depende de la zona del dispositivo", () => {
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(sumarDias("2026-03-01", -1), "2026-02-28");
  assert.equal(sumarDias("2026-12-23", -6), "2026-12-17");
});

test("el rango de un día de México va de medianoche a medianoche de México", () => {
  const { inicio, fin } = getMexicoRango("2026-12-22");
  assert.equal(inicio.toISOString(), "2026-12-22T06:00:00.000Z");
  assert.equal(fin.toISOString(), "2026-12-23T06:00:00.000Z");
});
