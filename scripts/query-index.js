const QUERY_INDEX_URL = '/query-index.json';

let indexPromise = null;

/**
 * Reads every query-index entry, following pagination so large indexes are complete.
 * The result is cached for the page, and a failed load is retried on the next call.
 *
 * @returns {Promise<Object[]>} Rejects when the index cannot be loaded
 */
export function loadQueryIndex() {
  if (!indexPromise) {
    indexPromise = readAllEntries().catch((error) => {
      indexPromise = null;
      throw error;
    });
  }

  return indexPromise;
}

async function readAllEntries() {
  const entries = [];
  let total = 0;

  do {
    const url = new URL(QUERY_INDEX_URL, window.location.origin);

    if (entries.length) {
      url.searchParams.set('offset', String(entries.length));
    }

    // eslint-disable-next-line no-await-in-loop
    const response = await fetch(url, { headers: { Accept: 'application/json' } });

    if (!response.ok) {
      throw new Error(`Query index request failed: ${response.status}`);
    }

    // eslint-disable-next-line no-await-in-loop
    const json = await response.json();
    const batch = Array.isArray(json.data) ? json.data : [];

    if (!batch.length) {
      break;
    }

    entries.push(...batch);
    total = Number(json.total) || 0;
  } while (entries.length < total);

  return entries;
}

/**
 * Returns all query-index entries, or an empty array when the index cannot be loaded.
 *
 * @returns {Promise<Object[]>}
 */
export async function getQueryIndex() {
  try {
    return await loadQueryIndex();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to load query index.', error);

    return [];
  }
}

/**
 * Returns the entries matching a predicate.
 *
 * Example:
 * findEntries((entry) => entry.category === 'mobile')
 *
 * @param {(entry: Object) => boolean} predicate
 * @returns {Promise<Object[]>}
 */
export async function findEntries(predicate) {
  const data = await getQueryIndex();

  return data.filter(predicate);
}

/**
 * Returns the first entry matching a predicate, or null.
 *
 * @param {(entry: Object) => boolean} predicate
 * @returns {Promise<Object|null>}
 */
export async function findEntry(predicate) {
  const data = await getQueryIndex();

  return data.find(predicate) || null;
}

/**
 * Find any indexed page by path.
 *
 * Example:
 * findPageByPath('/category/mobiles')
 *
 * @param {string} path
 * @returns {Promise<Object|null>}
 */
export function findPageByPath(path) {
  if (!path) {
    return Promise.resolve(null);
  }

  return findEntry((entry) => entry.path === path);
}

/**
 * Find category page using category slug.
 *
 * Example:
 * findCategoryPage('mobiles') searches /category/mobiles
 *
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export function findCategoryPage(slug) {
  if (!slug) {
    return Promise.resolve(null);
  }

  return findPageByPath(`/category/${slug}`);
}

/**
 * Find PDP using product slug.
 *
 * Example:
 * findProductPage('samsung-galaxy-s25-ultra')
 *
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export function findProductPage(slug) {
  if (!slug) {
    return Promise.resolve(null);
  }

  return findEntry((entry) => entry.slug === slug);
}

/**
 * Find PDP using product ID.
 *
 * Example:
 * findProductPageById('SAM-S25U')
 *
 * @param {string} productId
 * @returns {Promise<Object|null>}
 */
export function findProductPageById(productId) {
  if (!productId) {
    return Promise.resolve(null);
  }

  return findEntry((entry) => entry['product-id'] === productId);
}
