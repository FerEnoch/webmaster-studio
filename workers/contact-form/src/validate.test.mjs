import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateContact } from "./validate.mjs";

describe("validateContact", () => {
  it("acepta nombre + email", () => {
    const result = validateContact({ nombre: "Org Sur", email: "a@example.com" });
    assert.equal(result.ok, true);
    assert.deepEqual(result.errors, []);
    assert.equal(result.data.email, "a@example.com");
  });

  it("acepta nombre + teléfono sin email", () => {
    const result = validateContact({ nombre: "Org Sur", telefono: "342 517-7396" });
    assert.equal(result.ok, true);
  });

  it("rechaza sin nombre y sin medio de contacto", () => {
    const result = validateContact({});
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("nombre"));
    assert.ok(result.errors.includes("contacto"));
  });

  it("rechaza email inválido y teléfono corto", () => {
    const result = validateContact({ nombre: "Org", email: "no-es-mail", telefono: "12" });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("email"));
    assert.ok(result.errors.includes("telefono"));
  });

  it("al honeypot le responde ok para no orientar bots", () => {
    // El Worker convierte este caso en 200; acá la marca es el error "spam".
    const result = validateContact({ nombre: "Bot", email: "b@example.com", sitio: "http://spam" });
    assert.equal(result.ok, false);
    assert.deepEqual(result.errors, ["spam"]);
  });

  it("recorta y limita longitudes", () => {
    const result = validateContact({
      nombre: "  Org Sur  ",
      email: "a@example.com",
      detalle: "x".repeat(2001),
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.includes("detalle"));
  });
});
