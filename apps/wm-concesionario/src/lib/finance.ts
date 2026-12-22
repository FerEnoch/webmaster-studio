export const TNA = 42;
export const terms = [12, 24, 36, 48];
export const directTerms = [3, 6, 9];
export type Product = "credito" | "plan";
export function amountFromText(value: string) {
  if (!/^\d{1,16}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function contribution(price: number, pct: number, trade: number) {
  if (
    !Number.isSafeInteger(price) ||
    price <= 0 ||
    !Number.isSafeInteger(trade) ||
    trade < 0 ||
    !Number.isFinite(pct) ||
    pct < 0 ||
    pct > 100
  )
    throw new RangeError("Importe o porcentaje inválido");
  const target = Math.round((price * pct) / 100);
  const used = Math.min(trade, price);
  const cash = Math.max(0, target - used);
  const principal = price - used - cash;
  return {
    used,
    cash,
    principal,
    target,
    excess: trade - used,
    difference: price - used,
    total: cash + used,
  };
}

// TNA nominal: doce períodos mensuales. La cuota se redondea al peso;
// se conserva precisión interna y se ajusta el último vencimiento al saldo.
export function amortize(principal: number, count: number, annual: number) {
  if (
    !Number.isSafeInteger(principal) ||
    principal < 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 48 ||
    !Number.isFinite(annual) ||
    annual < 0 ||
    annual > 100
  )
    throw new RangeError("Capital, plazo o tasa inválidos");
  const rate = annual / 100 / 12;
  const payment = Math.round(
    rate === 0 ? principal / count : (principal * rate) / -Math.expm1(-count * Math.log1p(rate)),
  );
  let remaining = principal;
  const schedule = Array.from({ length: count }, (_, i) => {
    const opening = Math.round(remaining);
    const interest = remaining * rate;
    const final = i === count - 1;
    const capital = final ? remaining : Math.min(remaining, Math.max(0, payment - interest));
    remaining -= capital;
    // La diferencia entre saldos redondeados reconcilia cada fila y los totales
    // al peso. Los intereses del siguiente mes usan el saldo sin redondear.
    const installment = Math.round(capital + interest);
    const postedCapital = opening - Math.round(remaining);
    return {
      number: i + 1,
      interest,
      capital,
      remaining,
      payment: installment,
      postedCapital,
      postedInterest: installment - postedCapital,
    };
  });
  const total = schedule.reduce((sum, row) => sum + row.payment, 0);
  return { payment, schedule, total, interest: total - principal };
}
export function cuotaMensual(precio: number, anticipoPct: number, plazo: number, tasaAnual: number) {
  return amortize(contribution(precio, anticipoPct, 0).principal, plazo, tasaAnual).payment;
}
export function quote(price: number, product: Product, pct: number, trade: number, count: number) {
  if (product !== "plan" && product !== "credito") throw new RangeError("Producto inválido");
  const direct = product === "plan";
  if (
    !(direct ? directTerms : terms).includes(count) ||
    (!direct && (!Number.isInteger(pct) || pct % 5 !== 0 || pct < 10 || pct > 60))
  )
    throw new RangeError("Plazo o anticipo inválido");
  const parts = contribution(price, direct ? 20 : pct, trade);
  const missing = Math.max(0, Math.ceil((price * 3) / 10) - parts.total);
  const candidate =
    (direct || !missing) && parts.principal > 0 ? amortize(parts.principal, count, direct ? 0 : TNA) : null;
  // Un saldo muy pequeño puede producir cuotas de $0 o no amortizar
  // capital al redondear. Es un límite de precisión, no del producto.
  const roundingConflict =
    candidate?.schedule.some((row) => row.postedCapital <= 0 || row.payment <= 0) ?? false;
  const plan = roundingConflict ? null : candidate;
  return {
    ...parts,
    plan,
    roundingConflict,
    missing: direct ? 0 : missing,
    count,
    cost: plan ? parts.total + plan.total : null,
  };
}
