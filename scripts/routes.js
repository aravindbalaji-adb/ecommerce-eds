export function getCategoryUrl(slug) {
  const categorySlug = String(slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  return `/pages/category/${encodeURIComponent(categorySlug)}`;
}

export function getProductUrl(id) {
  return `/product/${encodeURIComponent(id)}`;
}

/**
 * Returns the segment after a route prefix, e.g. /pages/category/mobiles -> "mobiles".
 * Returns an empty string when the current path does not match.
 */
export function getRouteParam(prefix) {
  const match = window.location.pathname.match(new RegExp(`^${prefix}/([^/]+)/?$`));

  return match ? decodeURIComponent(match[1]) : '';
}

export function getCategoryRouteSlug() {
  return getRouteParam('/pages/category') || getRouteParam('/category');
}
