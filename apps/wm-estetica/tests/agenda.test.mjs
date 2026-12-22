import test from "node:test";
import assert from "node:assert/strict";
import { clases, tratamientos, turnos, money, sena, pack, natural, introPrice } from "../src/content/estetica.ts";
import { activities, available, bookingPath, matches, preselection, reservation } from "../src/lib/agenda.ts";

test("all six bookable treatments retain their durations, prices and groups", () => {
  assert.deepEqual(tratamientos.map(t => [t.id, t.category, t.minutes, t.price]), [
    ["limpieza", "Facial", 60, 62000], ["ritual", "Facial", 75, 84000],
    ["masaje", "Masajes", 60, 72000], ["cejas", "Cejas", 45, 38000],
    ["uñas", "Manos", 90, 56000], ["laser", "Depilación", 30, 240000],
  ]);
  assert.equal(money(tratamientos[0].price), "$ 62.000");
  assert.deepEqual(natural, { minutes: 30, price: 26000 });
  assert.equal(introPrice, 9900);
  assert.deepEqual(pack, { classes: 8, price: 148000, days: 60 });
  assert.equal(pack.price / pack.classes, 18500);
});

test("all classes keep their teachers, time, price, capacity and duration", () => {
  assert.deepEqual(clases.map(c => [c.id, c.teacher, c.minutes, c.price, available(c.id).map(s => [s.id,s.time,s.places])]), [
    ["descanso", "Carla Méndez", 60, 22000, [["sab-1000","10:00",6],["sab-1200","12:00",2]]],
    ["movilidad", "Nahuel Rivas", 60, 22000, [["mar-1915","19:15",4]]],
    ["fuerza", "Ivo Bauso", 60, 24000, [["jue-1830","18:30",3]]],
    ["ansiedad", "Carla Méndez", 75, 26000, [["jue-2015","20:15",4]]],
  ]);
  assert.equal(turnos.length, 13);
  assert.deepEqual(available("limpieza").map(s=>s.id), ["lun-1000","mar-1130","mar-1400","mie-1200","jue-1800","jue-1915","vie-0930","vie-1700"]);
});

test("every service and slot combination is checked at entry and at confirmation", () => {
  assert.equal(sena, 15000);
  for (const service of activities) {
    assert.equal(preselection(bookingPath(service).split("?")[1]).service, service);
    for (const slot of turnos) {
      const allowed = "slots" in service ? service.slots.includes(slot.id) : !clases.some(c => c.slots.includes(slot.id));
      const data = preselection(bookingPath(service,slot.id).split("?")[1]);
      const pass = reservation(service.id,slot.id);
      assert.equal(Boolean(pass), allowed);
      assert.equal(Boolean(data), allowed);
      if (allowed) {
        assert.equal(data.slot, slot);
        assert.match(pass.code,/^L-\d{5}$/);
        assert.equal(pass.balance, service.price - sena);
      }
    }
  }
  assert.deepEqual(available("missing"), []);
  assert.equal(reservation("limpieza","invalid"),undefined);
});

test("reject ambiguous, forged, incompatible or empty preselection", () => {
  for (const input of ["", "clase=", "servicio=descanso", "clase=ritual", "servicio=__proto__",
    "servicio=limpieza&precio=1", "clase=descanso&turno=lun-1000", "clase=descanso&turno=",
    "clase=descanso&turno=sab-1000&turno=sab-1200", "servicio=u%C3%B1as&clase=fuerza", "clase=fuerza&clase=fuerza",
    "servicio=ritual&servicio=cejas", "turno=sab-1200", "clase=ansiedad&turno=jue-1830"]) {
    assert.equal(preselection(input), undefined, input);
  }
  assert.equal(preselection("?servicio=u%C3%B1as").service.price, 56000);
});

test("optional commercial filters only return exact matches, including compatible times", () => {
  assert.equal(matches({}).length,3);
  assert.deepEqual(matches({type:"Yoga",minutes:60,budget:22000,when:"Noche"}).map(r=>r.service.id), ["movilidad"]);
  assert.equal(matches({type:"Yoga",minutes:45}).length,0);
  assert.equal(matches({type:"Masajes",budget:60000}).length,0);
  assert.equal(matches({type:"Manos",minutes:30}).length,0);
  assert.equal(matches({type:"Yoga",when:"Tarde"})[0].slot.id,"sab-1200");
  assert.deepEqual(matches({type:"Facial",when:"Mañana"}).map(r=>r.service.id),["limpieza","ritual"]);
});
