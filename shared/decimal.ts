/** Normalize an entered amount without converting it to a floating-point number. */
export function normalizeAmount(input: string): string {
  const text = input.trim();
  if (text === '' || text === '.') throw new Error('Enter an amount to convert.');
  const [whole, fraction = '', ...extra] = text.split('.');
  if (extra.length) throw new Error('Enter an amount with a single decimal point.');
  if (/[^0-9.]/.test(text)) throw new Error('Enter a nonnegative amount using digits and a decimal point.');
  if (whole.length > 24 || fraction.length > 24) {
    throw new Error('Use up to 24 digits before and after the decimal point.');
  }
  return (whole || '0') + (fraction ? '.' + fraction : '');
}

/** Decimal arithmetic with integer coefficients; round half up only at output. */
export function decimal(value: string): [bigint, bigint] {
  if (!/^\d{1,24}(\.\d{1,24})?$/.test(value)) throw new Error('Enter a nonnegative decimal with at most 24 digits on each side.');
  const [whole, fraction = ''] = value.split('.');
  return [BigInt(whole + fraction), 10n ** BigInt(fraction.length)];
}
export function convert(amount: string, from: string, to: string, places = 8): string {
  const [a, ad] = decimal(amount), [f, fd] = decimal(from), [t, td] = decimal(to);
  if (f <= 0n || t <= 0n) throw new Error('Invalid reference rate');
  const scale = 10n ** BigInt(places), n = a * t * fd * scale, d = ad * td * f;
  const rounded = (n * 2n + d) / (2n * d);
  const whole = rounded / scale, fraction = (rounded % scale).toString().padStart(places, '0').replace(/0+$/, '');
  return whole.toString() + (fraction ? '.' + fraction : '');
}
