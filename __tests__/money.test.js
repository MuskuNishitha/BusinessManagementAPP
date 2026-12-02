import {amountInput, money, toPaise} from '../src/money';

test('paise conversion preserves digits and Indian currency grouping', () => {
  expect(toPaise('120000.05')).toBe(12000005);
  expect(money(12000005)).toBe('₹1,20,000.05');
  expect(money(-5)).toBe('-₹0.05');
  expect(toPaise(amountInput(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
  expect(toPaise(amountInput(-Number.MAX_SAFE_INTEGER))).toBe(-Number.MAX_SAFE_INTEGER);
});

test('invalid precision and unsafe amounts are rejected', () => {
  expect(toPaise('1.001')).toBeNull();
  expect(toPaise('90071992547409.92')).toBeNull();
  expect(toPaise('1e2')).toBeNull();
  expect(toPaise('-0')).toBe(0);
});
