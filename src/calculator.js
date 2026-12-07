/**
 * Validates numeric operands for calculator operations.
 * @param {number} a
 * @param {number} b
 */
function assertFiniteNumbers(a, b) {
  if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) {
    throw new TypeError('Both operands must be finite numbers');
  }
}

/**
 * Adds two numbers.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function add(a, b) {
  assertFiniteNumbers(a, b);
  return a + b;
}

/**
 * Subtracts the second number from the first.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function subtract(a, b) {
  assertFiniteNumbers(a, b);
  return a - b;
}

/**
 * Multiplies two numbers.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function multiply(a, b) {
  assertFiniteNumbers(a, b);
  return a * b;
}

/**
 * Divides the first number by the second.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function divide(a, b) {
  assertFiniteNumbers(a, b);
  if (b === 0) {
    throw new RangeError('Cannot divide by zero');
  }
  return a / b;
}
