import { normalizeValue } from './product-utils.js';

const AVAILABLE_VALUES = ['in-stock', 'instock', 'available', 'true', 'yes'];
const URL_PATTERN = /^(https?:\/\/|\/)/;

/**
 * Returns the cells of each authored row. The block name row has one cell and is skipped.
 *
 * @param {HTMLElement} block Block
 * @returns {HTMLElement[][]}
 */
export function getTableRows(block) {
  return [...block.children]
    .map((row) => [...row.children])
    .filter((cells) => cells.length > 1);
}

/**
 * Returns an image or link target from a cell. Plain text is used only when it is a URL or path.
 *
 * @param {HTMLElement} cell Cell
 * @returns {string}
 */
export function getCellSource(cell) {
  const image = cell.querySelector('img');

  if (image) {
    return image.getAttribute('src') || '';
  }

  const link = cell.querySelector('a[href]');

  if (link) {
    return link.getAttribute('href') || '';
  }

  const text = cell.textContent.trim();

  return URL_PATTERN.test(text) ? text : '';
}

/**
 * Stock values can be a quantity ("12") or a status ("In stock").
 *
 * @param {*} value Stock value
 * @returns {boolean}
 */
export function isAvailable(value) {
  const text = String(value ?? '').trim();

  if (!text) {
    return false;
  }

  const quantity = Number(text);

  return Number.isNaN(quantity)
    ? AVAILABLE_VALUES.includes(normalizeValue(text))
    : quantity > 0;
}
