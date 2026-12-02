const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
});

const fraction = paise => String(Math.abs(paise % 100)).padStart(2, '0');
export const money = paise => rupees.format(Math.trunc(paise / 100)) + '.' + fraction(paise);
export const amountInput = paise =>
  (paise < 0 ? '-' : '') + Math.trunc(Math.abs(paise) / 100) + '.' + fraction(paise);

export function toPaise(text) {
  const value = text.trim();
  if (!/^-?\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole, remainder = ''] = value.replace(/^-/, '').split('.');
  const paise = Number(whole) * 100 + Number(remainder.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise)) return null;
  return paise && value.startsWith('-') ? -paise : paise;
}
