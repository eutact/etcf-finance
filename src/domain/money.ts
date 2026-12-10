// Rational arithmetic avoids IEEE-754 errors, including intermediate division.
// Values are rounded half-up once, when the final expression becomes CAD cents.
export function calculateCents(expression: string): number {
  const text = expression.trim();
  if (!text || text.length > 120)
    throw new Error(
      "Enter an amount or a short calculation, for example 5*15.",
    );
  const tokens = text.match(/\d+(?:\.\d{1,6})?|\.\d{1,6}|[()+*/-]/g);
  if (
    !tokens ||
    tokens.join("") !== text.replace(/\s/g, "") ||
    tokens.length > 64
  )
    throw new Error("Use numbers, +, −, *, / and parentheses only.");
  let at = 0,
    depth = 0;
  type Fraction = { n: bigint; d: bigint };
  const guard = (x: Fraction): Fraction => {
    if (x.d === 0n) throw new Error("A calculation cannot divide by zero.");
    if (x.d < 0n) {
      x.n = -x.n;
      x.d = -x.d;
    }
    if (x.n > 10n ** 50n || x.n < -(10n ** 50n) || x.d > 10n ** 50n)
      throw new Error("This calculation is too large.");
    return x;
  };
  const value = (): Fraction => {
    if (++depth > 12) throw new Error("Use fewer nested parentheses.");
    const token = tokens[at++];
    let result: Fraction;
    if (token === "+" || token === "-") {
      result = value();
      if (token === "-") result.n = -result.n;
    } else if (token === "(") {
      result = sum();
      if (tokens[at++] !== ")")
        throw new Error("Check the closing parentheses.");
    } else if (token && /^(?:\d|\.\d)/.test(token)) {
      const [whole, decimal = ""] = token.split(".");
      result = { n: BigInt(whole + decimal), d: 10n ** BigInt(decimal.length) };
    } else throw new Error("Check the calculation. A number is missing.");
    depth--;
    return guard(result);
  };
  const product = (): Fraction => {
    let x = value();
    while (tokens[at] === "*" || tokens[at] === "/") {
      const op = tokens[at++],
        y = value();
      x = guard(
        op === "*"
          ? { n: x.n * y.n, d: x.d * y.d }
          : { n: x.n * y.d, d: x.d * y.n },
      );
    }
    return x;
  };
  const sum = (): Fraction => {
    let x = product();
    while (tokens[at] === "+" || tokens[at] === "-") {
      const op = tokens[at++],
        y = product();
      x = guard({
        n: x.n * y.d + (op === "+" ? 1n : -1n) * y.n * x.d,
        d: x.d * y.d,
      });
    }
    return x;
  };
  const result = sum();
  if (at !== tokens.length)
    throw new Error("Check the calculation and parentheses.");
  if (result.n < 0n)
    throw new Error(
      "Enter a positive amount. Use a void or correction for reversals.",
    );
  const cents = (result.n * 100n * 2n + result.d) / (result.d * 2n);
  if (cents > 100_000_000n)
    throw new Error("The maximum supported amount is $1,000,000.00.");
  return Number(cents);
}
export function assertCents(value: number, allowZero = false): number {
  if (
    !Number.isSafeInteger(value) ||
    value < (allowZero ? 0 : 1) ||
    value > 100_000_000
  )
    throw new Error("Enter a valid CAD amount in exact cents.");
  return value;
}
export const money = (cents: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(
    cents / 100,
  );
export const amountText = (cents: number) => (cents / 100).toFixed(2);
export function sumCents(values: number[]): number {
  const total = values.reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(total))
    throw new Error("The financial total is outside the supported range.");
  return total;
}
