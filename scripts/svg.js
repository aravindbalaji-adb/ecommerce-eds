const SVG_ATTRIBUTES = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

/**
 * Builds an SVG data URI usable as an <img> src.
 * Colour must be baked in because <img> SVGs ignore currentColor.
 * @param {string} paths Inner SVG markup
 * @param {string} color Stroke colour
 * @returns {string} Data URI
 */
export function createSvgDataUri(paths, color) {
  const svg = `<svg ${SVG_ATTRIBUTES} stroke="${color}">${paths}</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export const SVG_PATHS = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  chevronLeft: '<path d="M15 5l-7 7 7 7"/>',
  chevronRight: '<path d="M9 5l7 7-7 7"/>',
  heart: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>',
  heartPlus: '<path d="M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10"/><path d="M18 14v6M15 17h6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
};

/**
 * @param {string} name Key of SVG_PATHS
 * @param {string} [color] Stroke colour
 * @returns {string} Data URI
 */
export function getSvgIcon(name, color = '#15252c') {
  return createSvgDataUri(SVG_PATHS[name] || '', color);
}

export const CLOSE_ICON = getSvgIcon('close', '#15252c');
export const FILTER_ICON = getSvgIcon('filter', '#008557');

// Used as a CSS mask, so only the shape matters; the card CSS sets the colour.
export const PRODUCT_FALLBACK_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" fill="none"><rect x="26" y="30" width="44" height="36" rx="4" stroke="#9ca3af" stroke-width="4"/><circle cx="59" cy="41" r="4" fill="#9ca3af"/><path d="M28 62l13-14 9 9 7-6 13 11" stroke="#9ca3af" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>',
)}`;

// Used as a CSS mask; the card CSS sets the colour.
export const STAR_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>',
)}`;

export const EMPTY_ICON = getSvgIcon('search', '#000');
export const CHEVRON_LEFT_ICON = getSvgIcon('chevronLeft', '#15252c');
export const CHEVRON_RIGHT_ICON = getSvgIcon('chevronRight', '#15252c');
export const HEART_ICON = getSvgIcon('heart', '#008557');
export const HEART_PLUS_ICON = getSvgIcon('heartPlus', '#15252c');
export const TRASH_ICON = getSvgIcon('trash', '#15252c');

// Filled red heart for the active wishlist state.
export const HEART_FILLED_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#e11d48" d="M12 21s-8-5.2-8-11.2A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8 2.8C20 15.8 12 21 12 21z"/></svg>',
)}`;
