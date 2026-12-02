import { getCategoryUrl } from './routes.js';

const listPromises = new Map();
let categoryListEndpoint;

/**
 * Loads and caches pages from a product or category JSON list endpoint.
 *
 * @param {string} endpoint JSON endpoint
 * @returns {Promise<Object[]>}
 */
function loadList(endpoint) {
  if (!listPromises.has(endpoint)) {
    const request = readAllEntries(endpoint).catch((error) => {
      listPromises.delete(endpoint);
      throw error;
    });

    listPromises.set(endpoint, request);
  }

  return listPromises.get(endpoint);
}

async function readAllEntries(endpoint) {
  const entries = [];
  let total = 0;

  do {
    const url = new URL(endpoint, window.location.origin);

    if (entries.length) {
      url.searchParams.set('offset', String(entries.length));
    }

    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(url, { headers: { Accept: 'application/json' } });

    if (!response.ok) {
      throw new Error(`List request failed for ${endpoint}: ${response.status}`);
    }

    // eslint-disable-next-line no-await-in-loop
    const json = await response.json();
    const batch = Array.isArray(json) ? json : (Array.isArray(json.data) ? json.data : []);

    if (!batch.length) {
      break;
    }

    entries.push(...batch);
    total = Number(json.total) || 0;
  } while (entries.length < total);

  return entries;
}

async function getList(endpoint, label) {
  if (!endpoint) {
    // eslint-disable-next-line no-console
    console.error(`Unable to load ${label}.`, new Error(`${label} endpoint is required.`));
    return [];
  }

  try {
    return await loadList(endpoint);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(`Unable to load ${label}.`, error);

    return [];
  }
}

/**
 * Returns all product records from the endpoint authored in the Product List block.
 *
 * @param {string} endpoint JSON endpoint
 * @returns {Promise<Object[]>}
 */
export function getProductList(endpoint) {
  return getList(endpoint, 'product list');
}

/**
 * Returns all category records from a category list endpoint.
 *
 * @param {string} endpoint JSON endpoint
 * @returns {Promise<Object[]>}
 */
export function getCategoryList(endpoint) {
  if (!endpoint) {
    throw new Error('Category list endpoint is required.');
  }

  categoryListEndpoint = endpoint;
  return getList(endpoint, 'category list');
}

/**
 * Finds a category record by slug.
 *
 * @param {string} slug Category slug
 * @returns {Promise<Object|null|undefined>}
 */
export async function findCategoryPage(slug) {
  if (!slug) {
    return null;
  }

  const path = getCategoryUrl(slug).replace(/\/+$/, '');
  const legacyPath = `/category/${slug}`.replace(/\/+$/, '');
  const authoredEndpoint = [...document.querySelectorAll('.category a[href]')]
    .map((link) => link.getAttribute('href')?.trim())
    .find((endpoint) => endpoint && /\.json(?:[?#]|$)/i.test(endpoint));
  const endpoint = authoredEndpoint || categoryListEndpoint;

  if (!endpoint) {
    return undefined;
  }

  const categories = await getCategoryList(endpoint);

  return categories.find((category) => (
    String(category.path || '').replace(/\/+$/, '') === path
    || String(category.path || '').replace(/\/+$/, '') === legacyPath
    || String(category.slug || '').trim() === slug
  )) || null;
}
