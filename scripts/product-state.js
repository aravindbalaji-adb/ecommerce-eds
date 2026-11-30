/**
 * Shared selected-variant store. Product Variants writes to it and Product Detail
 * and Product Gallery Block read from it. Each subscriber is called immediately
 * with the current value, so block decoration order does not matter.
 */

const listeners = new Set();
let selectedVariant = null;

/**
 * @param {Object|null} variant Selected variant ({ sku, label, price, stock, image })
 */
export function setSelectedVariant(variant) {
  selectedVariant = variant;
  listeners.forEach((listener) => listener(selectedVariant));
}

/**
 * @param {(variant: Object|null) => void} listener
 */
export function subscribeVariant(listener) {
  listeners.add(listener);
  listener(selectedVariant);
}
