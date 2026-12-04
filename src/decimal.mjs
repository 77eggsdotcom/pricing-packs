import assert from 'node:assert/strict';

const decimalPattern = /^-?(0|[1-9][0-9]*)(\.[0-9]*[1-9])?$/;

// Decimal values are coefficient * 10^-scale. Each arithmetic result rounds to
// 40 significant digits, half-even. BigInt keeps inputs out of binary floats.
const abs = number => number < 0n ? -number : number;
const digits = number => abs(number).toString().length;
const pow10 = exponent => 10n ** BigInt(exponent);
export const zero = { coefficient: 0n, scale: 0 };

function roundQuotient(numerator, denominator) {
  assert(denominator !== 0n, 'Division by zero');
  const unsigned = abs(numerator), divisor = abs(denominator);
  let quotient = unsigned / divisor;
  const remainder = (unsigned % divisor) * 2n;
  if (remainder > divisor || (remainder === divisor && quotient % 2n !== 0n)) quotient += 1n;
  return (numerator < 0n) === (denominator < 0n) ? quotient : -quotient;
}

function decimal(coefficient, scale, round = true) {
  if (coefficient === 0n) return zero;
  const excess = digits(coefficient) - 40;
  if (round && excess > 0) {
    coefficient = roundQuotient(coefficient, pow10(excess));
    scale -= excess;
  }
  while (coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }
  const exponent = digits(coefficient) - scale - 1;
  assert(exponent >= -100 && exponent <= 100, 'Decimal result is outside the supported exponent range');
  return { coefficient, scale };
}

export function parseDecimal(value, path) {
  assert(typeof value === 'string' && value.length <= 104 && value !== '-0' && decimalPattern.test(value),
    path + ' must be a canonical decimal string');
  const [whole, fraction = ''] = value.split('.');
  const output = decimal(BigInt(whole + fraction), fraction.length, false);
  assert(digits(output.coefficient) <= 40, path + ' exceeds 40 significant digits');
  return output;
}

export function formatDecimal(value) {
  if (typeof value === 'boolean') return value;
  const { coefficient, scale } = value;
  const magnitude = abs(coefficient).toString();
  const sign = coefficient < 0n ? '-' : '';
  if (scale <= 0) return sign + magnitude + '0'.repeat(-scale);
  const padded = magnitude.padStart(scale + 1, '0');
  return sign + padded.slice(0, -scale) + '.' + padded.slice(-scale);
}

function align(left, right) {
  const scale = Math.max(left.scale, right.scale);
  return [left.coefficient * pow10(scale - left.scale), right.coefficient * pow10(scale - right.scale), scale];
}

export function add(left, right) {
  const [a, b, scale] = align(left, right);
  return decimal(a + b, scale);
}

export function negate(value) {
  return { coefficient: -value.coefficient, scale: value.scale };
}

export function compare(left, right) {
  const [a, b] = align(left, right);
  return a < b ? -1 : a > b ? 1 : 0;
}

export function multiply(left, right) {
  return decimal(left.coefficient * right.coefficient, left.scale + right.scale);
}

export function divide(left, right) {
  assert(right.coefficient !== 0n, 'Division by zero');
  if (left.coefficient === 0n) return zero;
  const numerator = abs(left.coefficient), denominator = abs(right.coefficient);
  const difference = digits(numerator) - digits(denominator);
  const below = difference >= 0 ? numerator < denominator * pow10(difference) : numerator * pow10(-difference) < denominator;
  const shift = 39 - difference + (below ? 1 : 0);
  const quotient = roundQuotient(left.coefficient * pow10(Math.max(0, shift)), right.coefficient * pow10(Math.max(0, -shift)));
  return decimal(quotient, shift + left.scale - right.scale);
}

export function integerRound(value, up) {
  if (value.scale <= 0) return value;
  const divisor = pow10(value.scale);
  const quotient = value.coefficient / divisor;
  const remainder = value.coefficient % divisor;
  const correction = up && remainder > 0n ? 1n : !up && remainder < 0n ? -1n : 0n;
  return decimal(quotient + correction, 0);
}

export function aggregate(kind, terms) {
  const choose = kind === 'min' ? (a, b) => compare(a, b) < 0 ? a : b : (a, b) => compare(a, b) > 0 ? a : b;
  if (kind === 'min' || kind === 'max') return terms.reduce(choose);
  const total = terms.reduce(add);
  return kind === 'avg' ? divide(total, decimal(BigInt(terms.length), 0)) : total;
}

