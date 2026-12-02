/**
 * Safely converts a value to a number.
 *
 * @param {*} value Value
 * @param {number} fallback Fallback value
 * @returns {number}
 */
export default function toNumber(value, fallback = 0) {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : fallback;
}

/**
 * Parses a price string such as "₹85,000" into a number. Returns 0 when there is no number.
 *
 * @param {*} value Price
 * @returns {number}
 */
export function toAmount(value) {
  const amount = parseFloat(String(value ?? '').replace(/[^\d.]/g, ''));

  return Number.isNaN(amount) ? 0 : amount;
}

/**
 * Formats a price based on its currency.
 *
 * @param {*} value Price
 * @param {string} currency Currency code
 * @returns {string}
 */
export function formatPrice(value, currency = 'INR') {
  const price = toAmount(value);

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch (error) {
    return `\u20B9${price.toLocaleString('en-IN')}`;
  }
}

/**
 * Normalizes values for URL and data matching.
 *
 * @param {*} value Value
 * @returns {string}
 */
export function normalizeValue(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
