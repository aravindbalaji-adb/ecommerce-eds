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

/**
 * Gets rows from a spreadsheet JSON response.
 *
 * Supports multi-sheet JSON ({ products: { data }, 'product-additional': { data } },
 * with or without the "shared-" prefix) and single-sheet JSON ({ data }).
 *
 * @param {Object} json Parsed response
 * @param {string} sheet Sheet name, e.g. "products"
 * @param {boolean} [useRoot=false] Fall back to the root "data" of a single-sheet response
 * @returns {Object[]|null} Rows, or null when the sheet is not in the response
 */
export function getSheetRows(json, sheet, useRoot = false) {
  const rows = json?.[sheet]?.data ?? json?.[`shared-${sheet}`]?.data ?? (useRoot ? json?.data : null);
  return Array.isArray(rows) ? rows : null;
}
