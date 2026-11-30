/**
 * SmartShop SEO: meta tags, canonical URL and JSON-LD structured data.
 * Adobe Experience Manager Edge Delivery Services
 */
import { toAmount } from './product-utils.js';

const SITE_NAME = 'SmartShop';
const SCHEMA_ATTRIBUTE = 'data-smartshop-schema';
const structuredData = new Map();

/**
 * Reads a page metadata value from the authored Metadata block (rendered in <head>).
 *
 * @param {string} name Metadata name, e.g. "product-id"
 * @returns {string}
 */
export function getPageMeta(name) {
  return document.head.querySelector(`meta[name="${name}"]`)
    ?.getAttribute('content')?.trim() || '';
}

/**
 * Derives the short product name from the authored title by dropping the marketing text after a dash.
 * Idempotent, so it is safe on a title that has already been reduced.
 * @param {string} title Full product title
 * @returns {string}
 */
export function getProductName(title) {
  return title.split(/\s[–-]\s/)[0].trim();
}

function getProperty(property) {
  return document.head.querySelector(`meta[property="${property}"]`)
    ?.getAttribute('content')?.trim() || '';
}

/**
 * Creates or updates a single meta tag, so repeated calls never duplicate it.
 */
function setMeta(attribute, key, content) {
  if (!content) return;

  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }

  element.setAttribute('content', content);
}

function getCanonicalUrl() {
  const existing = document.head.querySelector('link[rel="canonical"]');

  if (existing?.href) {
    return existing.href;
  }

  // Query strings (filters, pagination, sort) are not canonical.
  return `${window.location.origin}${window.location.pathname}`;
}

function setCanonical(url) {
  let canonical = document.head.querySelector('link[rel="canonical"]');

  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.append(canonical);
  }

  canonical.href = url;
}

function renderStructuredData() {
  const graph = [
    {
      '@type': 'WebSite',
      '@id': `${window.location.origin}/#website`,
      name: SITE_NAME,
      url: window.location.origin,
    },
    ...structuredData.values(),
  ];

  let script = document.head.querySelector(`script[${SCHEMA_ATTRIBUTE}]`);

  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute(SCHEMA_ATTRIBUTE, '');
    document.head.append(script);
  }

  // Escape "<" so a value such as "</script>" cannot end the script element early.
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replaceAll('<', '\\u003c');
}

/**
 * Adds, replaces or removes a JSON-LD node. All nodes share one script element.
 *
 * @param {string} key Node key, e.g. "product" or "itemlist"
 * @param {Object|null} node Schema.org node, or null to remove it
 */
export function setStructuredData(key, node) {
  if (node) {
    structuredData.set(key, node);
  } else {
    structuredData.delete(key);
  }

  renderStructuredData();
}

/**
 * Sets the document-wide SEO tags. Runs before blocks decorate, so block-specific
 * data (variant price, stock) is pushed later with setStructuredData.
 */
export default function decorateSEO() {
  const isProduct = Boolean(getPageMeta('product-id'));
  // Product pages use the product name (title field, before any " | " suffix) and the subtitle.
  const title = isProduct
    ? getProductName(document.title) || SITE_NAME
    : document.title || SITE_NAME;
  const description = isProduct ? getPageMeta('subtitle') : getPageMeta('description');
  const canonical = getCanonicalUrl();
  const image = getProperty('og:image') || getPageMeta('image');
  const currency = getPageMeta('currency') || 'INR';
  const sellingPrice = toAmount(getPageMeta('discounted-price') || getPageMeta('price'));

  if (isProduct && title !== document.title) {
    document.title = title;
  }

  setCanonical(canonical);
  setMeta('name', 'description', description);

  setMeta('property', 'og:type', isProduct ? 'product' : 'website');
  setMeta('property', 'og:site_name', SITE_NAME);
  setMeta('property', 'og:title', title);
  setMeta('property', 'og:description', description);
  setMeta('property', 'og:url', canonical);
  setMeta('property', 'og:image', image);

  if (isProduct && sellingPrice) {
    setMeta('property', 'product:price:amount', String(sellingPrice));
    setMeta('property', 'product:price:currency', currency);
  }

  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', title);
  setMeta('name', 'twitter:description', description);
  setMeta('name', 'twitter:image', image);

  if (!getPageMeta('robots')) {
    setMeta('name', 'robots', 'index, follow');
  }

  renderStructuredData();
}
