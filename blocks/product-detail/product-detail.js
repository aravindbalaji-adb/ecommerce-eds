import { HEART_FILLED_ICON, HEART_PLUS_ICON, STAR_ICON } from '../../scripts/svg.js';
import { addToCart, buyNow } from '../../scripts/cart-state.js';
import { createProductDetailBreadcrumb } from '../../scripts/breadcrumb-trails.js';
import { getPageMeta, getProductName, setStructuredData } from '../../scripts/seo.js';
import { subscribeVariant } from '../../scripts/product-state.js';
import { isAvailable } from '../../scripts/product-table.js';
import toNumber, { formatPrice, normalizeValue, toAmount } from '../../scripts/product-utils.js';
import { isFavorite, setFavorite } from '../../scripts/user-store.js';

const AVAILABILITY = {
  true: 'https://schema.org/InStock',
  false: 'https://schema.org/OutOfStock',
};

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

/**
 * Reads the product from the page head metadata written by the authored Metadata block.
 * The category comes from the URL (/products/<category>/<slug>), not from the index field.
 */
function readProduct() {
  const id = getPageMeta('product-id');

  if (!id) {
    return null;
  }

  const [, category = ''] = window.location.pathname.split('/').filter(Boolean);
  const mrp = toAmount(getPageMeta('price'));
  const offerPrice = toAmount(getPageMeta('offer-price'));

  return {
    id,
    slug: getPageMeta('slug'),
    category: normalizeValue(category),
    title: getPageMeta('name') || getProductName(document.title),
    subtitle: getPageMeta('subtitle'),
    brand: getPageMeta('brand'),
    description: getPageMeta('description'),
    subCategory: getPageMeta('sub-category'),
    currency: getPageMeta('currency') || 'INR',
    mrp,
    selling: offerPrice || toAmount(getPageMeta('discounted-price')) || mrp,
    offerPercentage: toAmount(getPageMeta('offer-percentage')),
    rating: getPageMeta('rating'),
    reviews: getPageMeta('reviews'),
    stockStatus: getPageMeta('stock-status'),
    image: getPageMeta('image'),
  };
}

/**
 * Combines the product with the selected variant. A variant price of 0 falls back to
 * the product's selling price. Stock comes from the variant, then the product status,
 * and is treated as in stock when neither is authored.
 */
function resolveView(product, variant) {
  const selling = variant?.price || product.selling;
  const calculatedDiscount = product.mrp > selling
    ? Math.round(((product.mrp - selling) / product.mrp) * 100)
    : 0;
  const discount = product.mrp > selling
    ? (variant?.price
      ? calculatedDiscount
      : (product.offerPercentage || calculatedDiscount))
    : 0;
  let inStock = true;

  if (variant?.stock) {
    inStock = isAvailable(variant.stock);
  } else if (product.stockStatus) {
    inStock = isAvailable(product.stockStatus);
  }

  return {
    id: variant?.sku || product.id,
    label: variant?.label || '',
    image: variant?.image || product.image,
    selling,
    mrp: product.mrp,
    discount,
    inStock,
  };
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

function renderPricing(container, product, view) {
  container.replaceChildren();

  if (!view.selling) {
    return;
  }

  container.append(createElement('span', 'product-detail-price', formatPrice(view.selling, product.currency)));

  if (view.mrp > view.selling) {
    container.append(createElement('del', '', formatPrice(view.mrp, product.currency)));
  }

  if (view.discount) {
    container.append(createElement('span', 'product-detail-discount', `${view.discount}% OFF`));
  }
}

function renderStock(element, inStock) {
  element.className = `product-detail-stock ${inStock ? 'in-stock' : 'out-of-stock'}`;
  element.textContent = inStock ? 'In stock' : 'Out of stock';
}

// Variants without their own image fall back to the image the gallery is showing.
function imageFor(view) {
  const shown = document.querySelector('.product-gallery-block .product-detail-stage img');
  return toAbsoluteUrl(view.image || shown?.getAttribute('src') || '');
}

// The full item is stored so the cart can render it without re-reading the catalog.
function cartItemFor(product, view) {
  return {
    id: String(view.id),
    name: product.title,
    image: imageFor(view),
    price: view.selling,
    mrp: view.mrp,
    stock: 'In stock',
    attributes: view.label ? [['Variant', view.label]] : [],
  };
}

function createActions(product, getView) {
  const actions = createElement('div', 'product-detail-actions');
  const cartWrapper = createElement('p', 'button-wrapper');
  const cartButton = createElement('button', 'button secondary outlined md full-width');
  const cartLabel = createElement('span', 'button-label', 'Add to cart');
  cartButton.type = 'button';
  cartButton.title = 'Add to cart';
  cartButton.append(cartLabel);
  cartWrapper.append(cartButton);

  const buyWrapper = createElement('p', 'button-wrapper');
  const buyButton = createElement('button', 'button success contained md full-width');
  const buyLabel = createElement('span', 'button-label', 'Buy now');
  buyButton.type = 'button';
  buyButton.title = 'Buy now';
  buyButton.append(buyLabel);
  buyWrapper.append(buyButton);

  cartButton.addEventListener('click', (event) => {
    event.preventDefault();

    const view = getView();

    if (view.inStock) {
      addToCart(cartItemFor(product, view));
      window.location.href = '/cart';
    }
  });

  buyButton.addEventListener('click', (event) => {
    event.preventDefault();

    const view = getView();

    if (view.inStock) {
      buyNow(cartItemFor(product, view));
      window.location.href = '/checkout';
    }
  });

  actions.append(cartWrapper, buyWrapper);

  return {
    element: actions,
    update(inStock) {
      [cartButton, buyButton].forEach((button) => {
        button.disabled = !inStock;
      });
    },
  };
}

function createWishlist(product, getView) {
  const wrapper = createElement('p', 'button-wrapper product-detail-wishlist');
  const button = createElement('button', 'button secondary outlined md icon-only');
  const icon = createElement('span', 'icon icon-heart');
  const image = createElement('img');

  button.type = 'button';
  button.title = 'Add to wishlist';
  button.setAttribute('aria-label', button.title);
  icon.setAttribute('aria-hidden', 'true');
  image.src = HEART_PLUS_ICON;
  image.alt = '';
  image.dataset.iconName = 'heart';
  image.width = 16;
  image.height = 16;
  image.loading = 'lazy';
  icon.append(image);
  button.append(icon);
  wrapper.append(button);

  const setPressed = (pressed) => {
    button.setAttribute('aria-pressed', String(pressed));
    button.title = pressed ? 'Remove from wishlist' : 'Add to wishlist';

    const currentImage = button.querySelector('img');

    if (currentImage) {
      currentImage.src = pressed ? HEART_FILLED_ICON : HEART_PLUS_ICON;
    }
  };

  button.addEventListener('click', (event) => {
    event.preventDefault();

    const view = getView();
    const pressed = button.getAttribute('aria-pressed') !== 'true';

    setPressed(pressed);
    setFavorite({
      id: view.id,
      slug: product.slug,
      title: product.title,
      color: view.label,
      brand: product.brand,
      subtitle: product.subtitle,
      price: view.selling,
      'original-price': view.mrp > view.selling ? view.mrp : '',
      discount: view.discount,
      currency: product.currency,
      image: imageFor(view),
    }, pressed);
  });

  return {
    element: wrapper,
    refresh: () => setPressed(isFavorite(getView().id)),
  };
}

/**
 * The favourite button sits at the top right of the gallery stage. Without a gallery
 * on the page it stays in the top bar.
 */
function mountWishlist(element, topbar) {
  const stage = document.querySelector('.product-gallery-block .product-detail-stage');

  (stage || topbar).append(element);
}

function toAbsoluteUrl(src) {
  try {
    return new URL(src, window.location.href).href;
  } catch (error) {
    return '';
  }
}

function updateSchema(product, view) {
  const url = window.location.href;
  const images = [...new Set([view.image, product.image].map(toAbsoluteUrl).filter(Boolean))];
  const hasRating = toNumber(product.rating) > 0 && toNumber(product.reviews) > 0;

  setStructuredData('product', {
    '@type': 'Product',
    name: product.title,
    description: product.description || undefined,
    sku: view.id,
    productID: product.id,
    url,
    image: images,
    brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
    category: product.subCategory || undefined,
    offers: view.selling ? {
      '@type': 'Offer',
      url,
      priceCurrency: product.currency,
      price: view.selling,
      availability: AVAILABILITY[view.inStock],
      itemCondition: 'https://schema.org/NewCondition',
    } : undefined,
    aggregateRating: hasRating ? {
      '@type': 'AggregateRating',
      ratingValue: toNumber(product.rating),
      reviewCount: toNumber(product.reviews),
      bestRating: 5,
      worstRating: 1,
    } : undefined,
  });
}

function renderMessage(block, title, message) {
  const empty = createElement('div', 'product-detail-message');

  empty.append(createElement('h1', '', title), createElement('p', '', message));
  block.replaceChildren(empty);
}

/**
 * Product Detail block. Product data comes from the page head metadata, and the
 * selected colour variant (Product Variants block) updates price, stock and actions.
 *
 * @param {HTMLElement} block Block
 */
export default function decorate(block) {
  const product = readProduct();

  if (!product) {
    renderMessage(block, 'Product not found', 'This product is unavailable.');
    return;
  }

  let view = resolveView(product, null);
  const getView = () => view;
  const info = createElement('div', 'product-detail-info');
  const pricing = createElement('div', 'product-detail-pricing');
  const stock = createElement('p', 'product-detail-stock');
  const actions = createActions(product, getView);
  const wishlist = createWishlist(product, getView);
  const topbar = createElement('div', 'product-detail-topbar');

  if (product.brand) {
    info.append(createElement('p', 'product-detail-brand', product.brand));
  }

  info.append(createElement('h1', 'product-detail-title', product.title));

  if (product.subtitle) {
    info.append(createElement('p', 'product-detail-subtitle', product.subtitle));
  }

  const rating = createRating(product);

  if (rating) {
    info.append(rating);
  }

  info.append(pricing, stock);
  topbar.append(createProductDetailBreadcrumb({ title: product.title }, product.category));
  mountWishlist(wishlist.element, topbar);

  const children = [topbar, info, actions.element];

  // The meta description mirrors the subtitle for SEO, so skip it to avoid repeating the subtitle.
  if (product.description && product.description !== product.subtitle) {
    children.push(createElement('p', 'product-detail-description', product.description));
  }

  block.replaceChildren(...children);

  subscribeVariant((variant) => {
    view = resolveView(product, variant);
    renderPricing(pricing, product, view);
    renderStock(stock, view.inStock);
    actions.update(view.inStock);
    wishlist.refresh();
    updateSchema(product, view);
  });
}
