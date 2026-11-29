export function getCategoryUrl(slug) {
  return `/category/${encodeURIComponent(slug)}`;
}

export function getProductUrl(id) {
  return `/product/${encodeURIComponent(id)}`;
}

/**
 * Returns the segment after a route prefix, e.g. /category/mobiles -> "mobiles".
 * Returns an empty string when the current path does not match.
 */
export function getRouteParam(prefix) {
  const match = window.location.pathname.match(new RegExp(`^${prefix}/([^/]+)/?$`));

  return match ? decodeURIComponent(match[1]) : '';
}
