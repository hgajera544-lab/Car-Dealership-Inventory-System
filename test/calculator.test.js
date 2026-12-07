import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { add, subtract, multiply, divide } from '../src/calculator.js';

describe('calculator', () => {
  it('adds two numbers accurately', () => {
    assert.equal(add(2, 3), 5);
    assert.equal(add(-4, 10), 6);
  });

  it('subtracts two numbers accurately', () => {
    assert.equal(subtract(10, 4), 6);
    assert.equal(subtract(3, 8), -5);
  });

  it('multiplies two numbers accurately', () => {
    assert.equal(multiply(6, 7), 42);
    assert.equal(multiply(-3, 5), -15);
  });

  it('divides two numbers accurately', () => {
    assert.equal(divide(20, 4), 5);
    assert.equal(divide(9, 2), 4.5);
  });

  it('handles negative numbers in division accurately', () => {
    assert.equal(divide(-12, 3), -4);
    assert.equal(divide(-12, -3), 4);
  });

  it('throws RangeError on division by zero [EXPECTED FAIL: Bug 3]', () => {
    assert.throws(() => divide(10, 0), RangeError);
  });

  it('throws RangeError on negative dividend division by zero [EXPECTED FAIL: Bug 3]', () => {
    assert.throws(() => divide(-5, 0), RangeError);
  });

  it('throws TypeError on non-finite or non-numeric inputs', () => {
    assert.throws(() => add('2', 3), TypeError);
    assert.throws(() => divide(10, Number.NaN), TypeError);
  });
});
