import { alquilerSugerido, ARS_PER_USD, cuotaMensual, estimarValuacion } from "./experiences";
import type { Property } from "./properties";

export const fields = {
  size: { label: "Superficie (m²)", min: 20, max: 10000, step: 1, key: "valuacion-m2" },
  deposit: { label: "Entrada (%)", min: 0, max: 90, step: 1, key: "credito-entrada" },
  rate: { label: "Tasa anual (%)", min: 0, max: 30, step: .5, key: "credito-tasa" },
  years: { label: "Plazo (años)", min: 5, max: 30, step: 1, key: "credito-anos" },
  basis: { label: "Base de cálculo (USD)", min: 1, max: 10000000, step: 1, key: "alquiler-base" },
};
export type Field = keyof typeof fields;
export type Inputs = Record<Field, string>;
export const number = (n: number) => n.toLocaleString("es-AR");
export const usd = (n: number) => `USD ${number(n)}`;

export function defaults(p: Property): Inputs {
  return {
    size: String(p.m2), deposit: "30", rate: "8", years: "20",
    basis: String(p.currency === "USD" ? p.price : Math.round(p.price / ARS_PER_USD)),
  };
}

export function valid(field: Field, value: string) {
  const n = Number(value);
  const { min, max, step } = fields[field];
  return value.trim() !== "" && Number.isFinite(n) && n >= min && n <= max && Number.isInteger(n / step);
}

export function calculate(p: Property, data: Inputs) {
  const size = Number(data.size);
  const estimate = valid("size", data.size) ? estimarValuacion(size, p.type, p.barrio) : null;
  const basis = Number(data.basis);
  const deposit = Number(data.deposit);
  const rate = Number(data.rate);
  const years = Number(data.years);
  const loan = p.op === "Venta" && valid("deposit",data.deposit) && valid("rate",data.rate) && valid("years",data.years);
  const monthly = loan ? cuotaMensual(p.price,deposit,rate,years)
    : p.op === "Alquiler" && valid("basis",data.basis) ? alquilerSugerido(basis,p.currency) : null;
  const advance = Math.round(p.price * deposit / 100);
  const principal = p.price - advance;
  // The monthly payment is already rounded. At zero interest the last instalment absorbs the difference.
  const interest = loan && rate > 0 && monthly !== null ? Math.max(0, monthly * years * 12 - principal) : 0;
  return { size, estimate, monthly, basis, deposit, rate, years, advance, principal, interest };
}
export type Scenario = ReturnType<typeof calculate>;
