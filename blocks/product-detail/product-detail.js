import { createButton } from '../button/button.js';
import {
  CHEVRON_RIGHT_ICON, HEART_FILLED_ICON, HEART_PLUS_ICON, STAR_ICON,
} from '../../scripts/svg.js';
import { buyNow } from '../../scripts/cart-state.js';
import { createProductDetailBreadcrumb } from '../../scripts/breadcrumb-trails.js';
import { getRouteParam } from '../../scripts/routes.js';
import toNumber, {
  formatPrice, getSheetRows, normalizeValue, toAmount,
} from '../../scripts/product-utils.js';
import { isFavorite, setFavorite } from '../../scripts/user-store.js';
import createGallery from './gallery.js';

const DEFAULT_JSON_URL = '/products.json';

const PRODUCT_SHEET = 'products';
const VARIANT_SHEET = 'product-variants';
const HIGHLIGHTS_SHEET = 'product-additional';
const SLUG_ALIASES = {
  'samsung-galaxy-s25-ultra-5g': 'samsung-galaxy-s25-ultra',
};
const GALLERY_KEYS = [1, 2, 3, 4, 5, 6].map((number) => `gallery-image-${number}`);

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text) {
    element.textContent = text;
  }

  return element;
}

function getCategorySlug(product) {
  if (!product['category-url']) {
    return normalizeValue(product.category);
  }

  try {
    const url = new URL(product['category-url'], window.location.origin);

    return normalizeValue(
      url.searchParams.get('category')
      || url.pathname.split('/').filter(Boolean).pop(),
    );
  } catch (error) {
    return normalizeValue(product.category);
  }
}

function isEnabled(value) {
  return !['false', 'no', '0'].includes(String(value ?? '').trim().toLowerCase());
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });

  if (!response.ok) {
    throw new Error(`Request failed: ${response.status}`);
  }

  return response.json();
}

async function fetchHighlightRows(jsonUrl, json) {
  const rows = getSheetRows(json, HIGHLIGHTS_SHEET);

  if (rows) {
    return rows;
  }

  // Single-sheet response: request the highlights sheet separately.
  try {
    const url = new URL(jsonUrl, window.location.origin);

    url.searchParams.set('sheet', HIGHLIGHTS_SHEET);

    return getSheetRows(await fetchJson(url), HIGHLIGHTS_SHEET, true) || [];
  } catch (error) {
    return [];
  }
}

function getHighlights(rows, ids) {
  return rows
    .filter((row) => (
      ids.includes(String(row['product-id']).trim())
      && isEnabled(row.enabled)
      && String(row.value || '').trim()
    ))
    .sort((first, second) => (Number(first['sort-order']) || 0) - (Number(second['sort-order']) || 0))
    .map((row) => ({
      section: String(row.section || '').trim(),
      type: String(row.type || '').trim(),
      label: String(row.label || '').trim(),
      value: String(row.value).trim(),
      icon: String(row.icon || '').trim(),
    }));
}

/**
 * Finds a product by slug (/product/<slug>) or product-id. A variant SKU
 * (used by the cart and wishlist) also resolves, with that colour preselected.
 */
function findProduct(products, variants, key) {
  const value = String(key || '').trim();

  if (!value) {
    return null;
  }

  const slug = normalizeValue(SLUG_ALIASES[normalizeValue(value)] || value);
  const product = products.find((row) => normalizeValue(row.slug) === slug)
    || products.find((row) => String(row['product-id']).trim() === value);

  if (product) {
    return { product, sku: '' };
  }

  const variant = variants.find((row) => String(row.sku).trim() === value);
  const parent = variant && products.find((row) => (
    String(row['product-id']).trim() === String(variant['product-id']).trim()
  ));

  return parent ? { product: parent, sku: value } : null;
}

function pickVariant(variants, sku) {
  return variants.find((row) => sku && String(row.sku).trim() === sku)
    || variants.find((row) => normalizeValue(row['is-default']) === 'true')
    || variants[0];
}

async function fetchProduct(jsonUrl, key) {
  const json = await fetchJson(jsonUrl);
  // Multi-sheet JSON nests rows under the sheet name; single-sheet JSON has them at the root.
  const products = getSheetRows(json, PRODUCT_SHEET, true);

  if (!products) {
    throw new Error('Product response does not contain a products sheet.');
  }

  const variants = (getSheetRows(json, VARIANT_SHEET) || []).filter((row) => isEnabled(row.enabled));
  const match = findProduct(
    products.filter((row) => isEnabled(row.enabled)),
    variants,
    key,
  );

  if (!match) {
    return null;
  }

  const productId = String(match.product['product-id']).trim();
  const productVariants = variants.filter((row) => String(row['product-id']).trim() === productId);
  const highlightIds = [productId, ...productVariants.map((row) => String(row['variant-id'] || '').trim())];

  return {
    product: match.product,
    selectedSku: match.sku,
    variants: productVariants,
    highlights: getHighlights(await fetchHighlightRows(jsonUrl, json), highlightIds),
  };
}

/**
 * Merges the product with the selected colour variant. Price, image, gallery,
 * stock and SKU come from the variant; the SKU becomes the item id.
 */
function buildView(product, variant) {
  return {
    ...product,
    ...variant,
    id: String(variant?.sku || product['product-id']).trim(),
    discount: String(variant?.['discount-percent'] || '').replace('%', '').trim(),
    'in-stock': String(!variant || normalizeValue(variant['stock-status']) === 'in-stock'),
  };
}

function createVariants(selected, variants, onSelect) {
  if (variants.length < 2) {
    return null;
  }

  const section = createElement('section', 'product-detail-variants');
  const list = createElement('ul', 'product-detail-variants-list');
  const heading = createElement('p', 'product-detail-variants-heading');

  heading.append(
    createElement('strong', '', 'Selected Color: '),
    createElement('span', '', selected.color || ''),
  );

  variants.forEach((variant) => {
    const sku = String(variant.sku).trim();
    const name = variant.color || sku;
    const item = createElement('li', 'product-detail-variant');
    const button = createElement('button', '');
    const imageUrl = String(variant['image-url'] || '').trim();

    button.type = 'button';
    button.dataset.sku = sku;
    button.title = name;
    button.setAttribute('aria-label', name);
    button.setAttribute('aria-pressed', String(sku === selected.id));

    button.addEventListener('click', () => onSelect(sku));

    if (variant['color-code']) {
      button.style.setProperty('--product-detail-swatch', variant['color-code']);
    }

    if (imageUrl) {
      const image = document.createElement('img');

      image.src = imageUrl;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        button.classList.add('is-swatch');
      });
      button.append(image);
    }

    item.append(button);
    list.append(item);
  });

  section.append(heading, list);

  return section;
}

function getImages(product) {
  const main = String(product['image-url'] || '').trim();
  const images = GALLERY_KEYS
    .map((key) => String(product[key] || '').trim())
    .filter(Boolean);

  // image-url is always the first stage image. Dedupe by asset path so the same
  // file given as a relative or absolute URL, or with different query strings, shows once.
  const seen = new Set();
  return [main, ...images].filter((src) => {
    if (!src) return false;
    let key = src;
    try {
      key = new URL(src, window.location.origin).pathname.toLowerCase();
    } catch (error) {
      // Keep the raw value as the key when it isn't a parsable URL.
    }
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function createRating(product) {
  if (!product.rating) {
    return null;
  }

  const rating = createElement('p', 'product-detail-rating');
  const star = createElement('span', 'product-detail-star');

  star.setAttribute('aria-hidden', 'true');
  star.style.setProperty('--product-star-icon', `url("${STAR_ICON}")`);

  rating.setAttribute(
    'aria-label',
    `${toNumber(product.rating)} out of 5 stars${product.reviews ? `, ${product.reviews} reviews` : ''}`,
  );
  rating.append(createElement('span', '', String(product.rating)), star);

  if (product.reviews) {
    rating.append(createElement('span', 'product-detail-reviews', `${product.reviews} reviews`));
  }

  return rating;
}

function createPricing(product) {
  if (!product.price) {
    return null;
  }

  const currency = product.currency || 'INR';
  const price = toAmount(product.price);
  const originalPrice = toAmount(product['original-price']);
  const pricing = createElement('div', 'product-detail-pricing');

  pricing.append(createElement('span', 'product-detail-price', formatPrice(price, currency)));

  if (originalPrice > price) {
    pricing.append(createElement('del', '', formatPrice(originalPrice, currency)));
  }

  if (product.discount) {
    pricing.append(createElement('span', 'product-detail-discount', `${product.discount}% OFF`));
  }

  return pricing;
}

function createWishlistButton(product, category) {
  const { wrapper, button } = createButton({
    href: '#',
    title: 'Add to wishlist',
    iconSrc: HEART_PLUS_ICON,
    iconName: 'heart',
    iconOnly: true,
    color: 'secondary',
    variant: 'outlined',
    size: 'md',
  });
 
  const setPressed = (pressed) => {
    button.setAttribute('aria-pressed', String(pressed));
    button.title = pressed ? 'Remove from wishlist' : 'Add to wishlist';

    const image = button.querySelector('img');

    if (image) {
      image.src = pressed ? HEART_FILLED_ICON : HEART_PLUS_ICON;
    }
  };

  wrapper.classList.add('product-detail-wishlist');
  setPressed(isFavorite(product.id));

  button.addEventListener('click', (event) => {
    event.preventDefault();

    const pressed = button.getAttribute('aria-pressed') !== 'true';

    setPressed(pressed);
    setFavorite({
      id: product.id,
      slug: product.slug || '',
      title: product.title,
      color: product.color || '',
      brand: product.brand || '',
      subtitle: product.subtitle || '',
      price: product.price || '',
      'original-price': product['original-price'] || '',
      discount: product.discount || '',
      currency: product.currency || 'INR',
      image: String(product['image-url'] || '').trim(),
      category,
    }, pressed);
  });

  return wrapper;
}
function createActions(product, inStock) {
  const actions = createElement('div', 'product-detail-actions');

  const { wrapper: cartWrapper, button: cart } = createButton({
    href: '#',
    title: 'Add to cart',  
    label: 'Add to cart',
    color: 'secondary',
    variant: 'outlined',
    size: 'md',
    fullWidth: true,
  });

  const { wrapper: buyWrapper, button: buy } = createButton({
    href: '#',
    title: 'Buy now',
    label: 'Buy now',
    color: 'success',
    variant: 'contained',
    size: 'md',
    fullWidth: true,
  });

  if (!inStock) {
    cart.setAttribute('aria-disabled', 'true');
    buy.setAttribute('aria-disabled', 'true');
  }

  cart.addEventListener('click', (event) => {
    event.preventDefault();
    if (inStock) {
      window.location.href = `/cart?add=${encodeURIComponent(product.id)}&qty=1`;
    }
  });

  buy.addEventListener('click', (event) => {
    event.preventDefault();
    if (inStock) {
      buyNow({
        id: String(product.id),
        name: product.title,
        price: toAmount(product.price),
      });
      window.location.href = '/checkout';
    }
  });

  actions.append(cartWrapper, buyWrapper);

  return actions;
}

function createHighlights(highlights) {
  if (!highlights.length) {
    return null;
  }

  const section = createElement('section', 'product-detail-highlights');
  const header = createElement('div', 'product-detail-highlights-header');
  const list = createElement('ul', 'product-detail-highlights-list');
  const listId = 'product-detail-highlights-list';
  const toggle = createElement('button', 'product-detail-highlights-toggle');

  list.id = listId;
  toggle.type = 'button';
  toggle.style.setProperty('--product-detail-chevron', `url("${CHEVRON_RIGHT_ICON}")`);
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-controls', listId);
  toggle.setAttribute('aria-label', 'Toggle product highlights');
  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';

    toggle.setAttribute('aria-expanded', String(!expanded));
    list.hidden = expanded;
  });

  header.append(
    createElement('h2', 'product-detail-highlights-title', highlights[0].section || 'Product highlights'),
    toggle,
  );

  highlights.forEach(({ type, label, value, icon }) => {
    const item = createElement('li', 'product-detail-highlight');
    const iconBox = createElement('span', 'product-detail-highlight-icon');

    item.dataset.type = type;
    iconBox.setAttribute('aria-hidden', 'true');

    if (icon) {
      const image = document.createElement('img');

      image.src = icon;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => image.remove());
      iconBox.append(image);
    }

    const text = createElement('span', 'product-detail-highlight-text', value);

    if (label) {
      text.title = label;
    }

    item.append(iconBox, text);
    list.append(item);
  });

  section.append(header, list);

  return section;
}
function createInfo(product, highlights, variants, onSelect) {
  const info = createElement('div', 'product-detail-info');
  const inStock = isEnabled(product['in-stock']);

  if (product.brand) {
    info.append(createElement('p', 'product-detail-brand', product.brand));
  }

  if (product.subtitle) {   
    info.append(createElement('h5', 'product-detail-title', product.subtitle));
  }  
  else {  
    info.append(createElement('h5', 'product-detail-title', product.title));
  }  

  [createRating(product), createPricing(product)].forEach((part) => {
    if (part) {
      info.append(part);     
    }
  });     

  info.append(createElement(
    'p',
    `product-detail-stock ${inStock ? 'in-stock' : 'out-of-stock'}`,
    inStock ? 'In stock' : 'Out of stock',
  ));

  const variantsSection = createVariants(product, variants, onSelect);

  if (variantsSection) {
    info.append(variantsSection);
  }

  if (product.description) {
    info.append(createElement('p', 'product-detail-description', product.description));
  }

  info.append(createActions(product, inStock));

  const highlightsSection = createHighlights(highlights);

  if (highlightsSection) {
    info.append(highlightsSection);
  }

  return info;
}

function renderMessage(block, title, message) {
  const empty = createElement('div', 'product-detail-message');

  empty.append(createElement('h1', '', title), createElement('p', '', message));
  block.replaceChildren(empty);
}

/**
 * Product Detail block.
 *
 * Block example:
 *
 * Product Detail
 * /products.json
 *
 * Page URL: /product/samsung-galaxy-s25-ultra-5g
 *
 * The page resolves the product by slug, then lists its colour variants
 * (product-variants rows with the same product-id). Picking a colour updates
 * the image, price, stock and SKU in place.
 *
 * @param {HTMLElement} block Block
 */
export default async function decorate(block) {
  const authoredLink = block.querySelector('a[href]');
  const jsonUrl = authoredLink?.href
    || block.textContent.trim()
    || DEFAULT_JSON_URL;
  const params = new URLSearchParams(window.location.search);
  const key = getRouteParam('/product') || params.get('id') || '';
  const category = normalizeValue(params.get('category'));
  // Fetched once; colour changes re-render from this data without a request.
  let data = null;
  let selectedSku = '';

  function renderLayout() {
    const product = buildView(data.product, pickVariant(data.variants, selectedSku));
    const productCategory = category || getCategorySlug(data.product);
    const layout = createElement('div', 'product-detail-layout');

    layout.append(
      createProductDetailBreadcrumb(product, productCategory),
      createGallery(
        getImages(product),
        product['image-alt'] || product.title,
        createWishlistButton(product, productCategory),
      ),
      createInfo(product, data.highlights, data.variants, (sku) => {
        selectedSku = sku;
        renderLayout();
        block.querySelector(`[data-sku="${CSS.escape(sku)}"]`)?.focus({ preventScroll: true });
      }),
    );
    block.replaceChildren(layout);
  }

  block.setAttribute('aria-busy', 'true');

  try {
    if (!key) {
      renderMessage(block, 'Product not found', 'No product was selected.');

      return;
    }

    data = await fetchProduct(jsonUrl, key);

    if (!data) {
      renderMessage(block, 'Product not found', 'This product is unavailable.');

      return;
    }

    selectedSku = params.get('sku') || data.selectedSku;
    document.title = data.product.title;
    renderLayout();
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to load product.', error);
    renderMessage(block, 'Something went wrong', 'Unable to load product details. Please try again.');
  } finally {
    block.removeAttribute('aria-busy');
  }
}
