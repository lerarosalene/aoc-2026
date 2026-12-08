type Scalar = number | bigint;

interface Rational {
  readonly num: bigint;
  readonly den: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;

  while (b !== 0n) {
    [a, b] = [b, a % b];
  }

  return a;
}

const ZERO: Rational = { num: 0n, den: 1n };
const ONE: Rational = { num: 1n, den: 1n };

function rational(num: bigint, den: bigint = 1n): Rational {
  if (den === 0n) {
    throw new RangeError("Division by zero");
  }

  if (num === 0n) {
    return ZERO;
  }

  if (den === 1n) {
    return { num, den };
  }

  if (num === den) {
    return ONE;
  }

  if (den < 0n) {
    num = -num;
    den = -den;
  }

  const g = gcd(num, den);

  return {
    num: num / g,
    den: den / g,
  };
}

export function toNumber(value: Rational): number {
  return Number(value.num) / Number(value.den);
}

function fromScalar(value: Scalar): Rational {
  if (typeof value === "bigint") {
    return rational(value);
  }

  if (value === 0) {
    return ZERO;
  }

  if (!Number.isFinite(value)) {
    throw new RangeError("Expected a finite number");
  }

  if (Number.isSafeInteger(value)) {
    return { num: BigInt(value), den: 1n };
  }

  const [mantissa, exponent = "0"] = value.toString().split("e");
  const [whole, fraction = ""] = mantissa.split(".");

  const num = BigInt(whole + fraction);
  const scale = fraction.length - Number(exponent);

  return scale >= 0
    ? rational(num, 10n ** BigInt(scale))
    : rational(num * 10n ** BigInt(-scale));
}

function div(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den, a.den * b.num);
}

function mul(a: Rational, b: Rational): Rational {
  return rational(a.num * b.num, a.den * b.den);
}

function sub(a: Rational, b: Rational): Rational {
  return rational(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function gauss(input: Array<Array<Scalar>>): Array<Array<Rational>> {
  if (input.length === 0) return [];

  const rows = input.length;
  const cols = input[0].length;

  if (input.some((row) => row.length !== cols)) {
    throw new Error("Matrix must be rectangular");
  }

  const internal = input.map((row) => row.map(fromScalar));
  let pivotRow = 0;

  for (let col = 0; col < cols && pivotRow < rows; col++) {
    let p = pivotRow;
    while (p < rows && internal[p][col].num === 0n) {
      p++;
    }

    if (p === rows) {
      continue;
    }
    [internal[pivotRow], internal[p]] = [internal[p], internal[pivotRow]];
    const pivot = internal[pivotRow][col];

    for (let c = col; c < cols; c++) {
      if (internal[pivotRow][c].num === 0n) {
        continue;
      }
      internal[pivotRow][c] = div(internal[pivotRow][c], pivot);
    }

    for (let r = 0; r < rows; r++) {
      if (r === pivotRow) {
        continue;
      }
      const factor = internal[r][col];
      if (factor.num === 0n) {
        continue;
      }
      for (let c = col; c < cols; c++) {
        if (internal[pivotRow][c].num === 0n) {
          continue;
        }
        internal[r][c] = sub(
          internal[r][c],
          mul(factor, internal[pivotRow][c]),
        );
      }
    }
    pivotRow++;
  }

  return internal;
}
