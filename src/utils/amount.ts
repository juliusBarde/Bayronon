const MAX_WHOLE_DIGITS = 12;

/** Keeps up to 12 whole digits and 2 decimals, without separators. */
export function sanitizeAmount(text: string): string {
  const [digits, ...decimals] = text.replace(/[^0-9.]/g, '').split('.');
  const whole = digits.replace(/^0+(?=\d)/, '').slice(0, MAX_WHOLE_DIGITS);
  return decimals.length > 0 ? `${whole}.${decimals.join('').slice(0, 2)}` : whole;
}

/** Adds thousands separators to a plain decimal string, e.g. 1234.5 becomes 1,234.5. */
export function addThousandsSeparators(amount: string): string {
  const [whole, decimals] = amount.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',');
  return decimals === undefined ? grouped : `${grouped}.${decimals}`;
}

export function formatCents(cents: number): string {
  return addThousandsSeparators((cents / 100).toFixed(2));
}

/** Finds the caret position in reformatted text that follows the same digits as before. */
export function getAmountCaret(typed: string, caret: number, formatted: string): number {
  let remaining = typed.slice(0, caret).replace(/[^0-9.]/g, '').length;
  let position = 0;
  while (remaining > 0 && position < formatted.length) {
    if (formatted[position] !== ',') {
      remaining -= 1;
    }
    position += 1;
  }
  return position;
}
