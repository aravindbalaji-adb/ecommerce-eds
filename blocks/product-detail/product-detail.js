import { createButton } from '../button/button.js';
import {
  CHEVRON_RIGHT_ICON, HEART_FILLED_ICON, HEART_PLUS_ICON, STAR_ICON,
} from '../../scripts/svg.js';
import { buyNow } from '../../scripts/cart-state.js';
import createBreadcrumb from '../../scripts/breadcrumb.js';
import toNumber, { formatPrice, getSheetRows, normalizeValue } from '../../scripts/product-utils.js';
import { isFavorite, setFavorite } from '../../scripts/user-store.js';
import createGallery from './gallery.js';

const DEFAULT_JSON_URL = '/products.json';
// Set by decorate() so colour changes re-render in place instead of reloading the page.
let navigateToVariant = null;

const HIGHLIGHTS_SHEET = 'product-highlights';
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

function formatLabel(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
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

function getHighlights(rows, productId) {
  return rows
    .filter((row) => (
      String(row['product-id']).trim() === productId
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

async function fetchProduct(jsonUrl, id, category) {
  const json = await fetchJson(jsonUrl);
  // Multi-sheet JSON nests rows under the sheet name; single-sheet JSON has them at the root.
  const rows = getSheetRows(json, 'products', true);

  if (!rows) {
    throw new Error('Product response does not contain a data array.');
  }

  const matches = rows.filter((item) => (
    (!item.type || normalizeValue(item.type) === 'product')
    && isEnabled(item.enabled)
    && String(item.id).trim() === id
  ));
  const product = matches.find((item) => getCategorySlug(item) === category) || matches[0] || null;

  if (!product) {
    return { product: null, highlights: [], variants: [] };
  }

  // Products sharing a slug are colour variants of the same model.
  const slug = normalizeValue(product.slug);
  const variants = slug
    ? rows.filter((item) => (
      (!item.type || normalizeValue(item.type) === 'product')
      && isEnabled(item.enabled)
      && normalizeValue(item.slug) === slug
    ))
    : [];

  return {
    product,
    variants,
    highlights: getHighlights(await fetchHighlightRows(jsonUrl, json), id),
  };
}

function createVariants(product, variants, category) {
  if (variants.length < 2) {
    return null;
  }

  const section = createElement('section', 'product-detail-variants');
  const list = createElement('ul', 'product-detail-variants-list');
  const heading = createElement('p', 'product-detail-variants-heading');

  heading.append(
    createElement('strong', '', 'Selected Color: '),
    createElement('span', '', product.color || ''),
  );

  variants.forEach((variant) => {
    const item = createElement('li', 'product-detail-variant');
    const link = document.createElement('a');
    const selected = String(variant.id).trim() === String(product.id).trim();
    const imageUrl = String(variant['image-url'] || '').trim();

    link.href = `${window.location.pathname}?category=${encodeURIComponent(category)}&id=${encodeURIComponent(variant.id)}`;
    link.title = variant.color || variant.title;
    link.setAttribute('aria-label', `${variant.color || variant.title}${selected ? ' (selected)' : ''}`);

    if (selected) {
      link.setAttribute('aria-current', 'true');
    }

    link.addEventListener('click', (event) => {
      if (navigateToVariant && !selected && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
        event.preventDefault();
        navigateToVariant(link.href);
      }
    });

    if (variant['color-code']) {
      link.style.setProperty('--product-detail-swatch', variant['color-code']);
    }

    if (imageUrl) {
      const image = document.createElement('img');

      image.src = imageUrl;
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        link.classList.add('is-swatch');
      });
      link.append(image);
    }

    item.append(link);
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

  // image-url is always the first stage image; the Set drops duplicates.
  return [...new Set([main, ...images].filter(Boolean))];
}

function createProductBreadcrumb(product, category) {
  return createBreadcrumb([
    { label: 'Home', href: '/' },
    ...(category
      ? [{ label: formatLabel(category), href: `/products?category=${encodeURIComponent(category)}` }]
      : []),
    { label: product.title },
  ]);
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
  const pricing = createElement('div', 'product-detail-pricing');

  pricing.append(createElement('span', 'product-detail-price', formatPrice(product.price, currency)));

  if (product['original-price']) {
    pricing.append(createElement('del', '', formatPrice(product['original-price'], currency)));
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
        price: toNumber(product.price),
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
function createInfo(product, highlights, variants, category) {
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

  const variantsSection = createVariants(product, variants, category);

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
 * Page URL: /product-detail?category=mobiles&id=PRD-001
 *
 * @param {HTMLElement} block Block
 */
export default async function decorate(block) {
  const authoredLink = block.querySelector('a[href]');
  const jsonUrl = authoredLink?.href
    || block.textContent.trim()
    || DEFAULT_JSON_URL;

  async function render() {
    const params = new URLSearchParams(window.location.search);
    const id = String(params.get('id') || '').trim();
    const category = normalizeValue(params.get('category'));

    block.setAttribute('aria-busy', 'true');

    if (!id) {
      renderMessage(block, 'Product not found', 'No product was selected.');
      block.removeAttribute('aria-busy');

      return;
    }

    try {
      const { product, highlights, variants } = await fetchProduct(jsonUrl, id, category);

      if (!product) {
        renderMessage(block, 'Product not found', 'This product is unavailable.');

        return;
      }

      document.title = product.title;

      const layout = createElement('div', 'product-detail-layout');
      const productCategory = category || getCategorySlug(product);

      layout.append(
        createProductBreadcrumb(product, productCategory),
        createGallery(
          getImages(product),
          product['image-alt'] || product.title,
          createWishlistButton(product, productCategory),
        ),
        createInfo(product, highlights, variants, productCategory),
      );
      block.replaceChildren(layout);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Unable to load product.', error);
      renderMessage(block, 'Something went wrong', 'Unable to load product details. Please try again.');
    } finally {
      block.removeAttribute('aria-busy');
    }
  }

  navigateToVariant = (url) => {
    window.history.pushState({}, '', url);
    render();
  };

  window.addEventListener('popstate', () => render());

  await render();
}
