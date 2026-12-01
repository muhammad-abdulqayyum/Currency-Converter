import { test } from 'node:test';
import assert from 'node:assert/strict';
import { convert, decimal, normalizeAmount } from '../shared/decimal.ts';
test('decimal arithmetic preserves cents and half-up rounding',()=>{assert.equal(convert('0.1','1','3',2),'0.3');assert.equal(convert('1.005','1','1',2),'1.01');assert.equal(convert('100','0.8','1',2),'125');});
test('crypto and denominations retain precision',()=>{assert.equal(convert('1','1','0.00001234',8),'0.00001234');assert.equal(convert('0.00001234','1','100000000',24),'1234');});
test('invalid amounts and rates are rejected',()=>{for(const input of ['-1','NaN','Infinity','1e9','', '1.2.3'])assert.throws(()=>decimal(input));assert.throws(()=>convert('1','0','1'));});

test('normalizes leading and trailing decimal points without losing precision', () => {
  assert.equal(normalizeAmount('100.'), '100');
  assert.equal(normalizeAmount('  .5  '), '0.5');
  const precise = '123456789012345678901234.000000000000000000000001';
  assert.equal(normalizeAmount(precise), precise);
  assert.deepEqual(decimal(normalizeAmount('.000000000000000000000001')), [1n, 10n ** 24n]);
});

test('reports missing, malformed, and oversized amounts', () => {
  for (const input of ['', '.', '   ']) assert.throws(() => normalizeAmount(input), /Enter an amount to convert/);
  assert.throws(() => normalizeAmount('100..5'), /single decimal point/);
  for (const input of ['-1', '1e2', '1,000']) assert.throws(() => normalizeAmount(input), /nonnegative/);
  for (const input of ['1'.repeat(25) + '.', '.' + '1'.repeat(25)]) {
    assert.throws(() => normalizeAmount(input), /24 digits/);
  }
});
