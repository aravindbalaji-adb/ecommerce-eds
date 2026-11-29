import { createButton } from '../button/button.js';
import { formatCurrency } from '../../scripts/cart-state.js';
import { getCategoryUrl, getProductUrl } from '../../scripts/routes.js';
import { getUser } from '../../scripts/user-store.js';
import { formatPrice } from '../../scripts/product-utils.js';
import { PRODUCT_FALLBACK_IMAGE } from '../../scripts/svg.js';

const BASE_PATH = '/account';

const NAV_ITEMS = [
  { key: 'overview', label: 'Overview' },
  { key: 'orders', label: 'Orders' },
  { key: 'favourite', label: 'Favourites' },
  { key: 'profile', label: 'Profile' },
  { key: 'addresses', label: 'Addresses' },
];

/**
 * Reads the section from the ?type= query parameter, e.g. /account?type=favourite.
 * Unknown or missing values fall back to the overview.
 *
 * @returns {string}
 */
function getCurrentSection() {
  const key = new URLSearchParams(window.location.search).get('type');
  return NAV_ITEMS.some((item) => item.key === key) ? key : 'overview';
}

const RECENT_ORDER_LIMIT = 5;

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : dateFormatter.format(date);
}

function createSidebar(user, current) {
  const aside = el('aside', 'account-sidebar');

  const avatar = el('span', 'account-avatar', user.username.charAt(0).toUpperCase());
  avatar.setAttribute('aria-hidden', 'true');
  const summary = el('div', 'account-summary');
  summary.append(avatar, el('p', 'account-name', user.username), el('p', 'account-email', user.email));

  const nav = el('nav', 'account-nav');
  nav.setAttribute('aria-label', 'Account sections');
  const list = el('ul', 'account-nav-list');
  NAV_ITEMS.forEach(({ key, label }) => {
    const link = el('a', '', label);
    link.href = `${BASE_PATH}?type=${key}`;
    if (key === current) link.setAttribute('aria-current', 'page');
    const item = el('li');
    item.append(link);
    list.append(item);
  });
  nav.append(list);

  aside.append(summary, nav);
  return aside;
}

function createSectionTitle(tag, id, text) {
  const title = el(tag, 'account-card-title', text);
  title.id = `${id}-title`;
  return title;
}

function createOverview(user) {
  const section = el('section', 'account-card');
  section.id = 'account-overview';
  const title = createSectionTitle('h1', 'account-overview', 'Account Overview');
  section.setAttribute('aria-labelledby', title.id);

  const header = el('div', 'account-card-header');
  header.append(title);
  const stats = el('ul', 'account-stats');
  [
    ['Orders', user.orders.length],
    ['Saved Items', user.favorites.length],
    ['Addresses', user.address ? 1 : 0],
  ].forEach(([label, count]) => {
    const item = el('li', 'account-stat');
    item.append(
      el('span', 'account-stat-value', String(count)),
      el('span', 'account-stat-label', label),
    );
    stats.append(item);
  });

  section.append(header, stats);
  return section;
}

function createOrderRow(order) {
  const item = el('li', 'account-order');
  const itemCount = order.items?.reduce((sum, line) => sum + line.quantity, 0) ?? 0;

  const thumb = el('span', 'account-order-thumb', String(itemCount));
  thumb.setAttribute('aria-label', `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`);

  const info = el('div', 'account-order-info');
  info.append(
    el('p', 'account-order-id', order.id),
    el('p', 'account-order-date', formatDate(order.date)),
  );

  const summary = el('div', 'account-order-summary');
  summary.append(
    el('span', 'account-order-total', formatCurrency(order.total)),
    el('span', 'account-status', order.status),
  );

  item.append(thumb, info, summary);
  return item;
}

function createOrders(orders) {
  const section = el('section', 'account-card');
  section.id = 'account-orders';
  const title = createSectionTitle('h2', 'account-orders', 'Recent Orders');
  section.setAttribute('aria-labelledby', title.id);
  section.append(title);

  if (!orders.length) {
    section.append(el('p', 'account-empty', 'You have not placed any orders yet.'));
    return section;
  }

  const list = el('ul', 'account-orders-list');
  orders.slice(0, RECENT_ORDER_LIMIT).forEach((order) => list.append(createOrderRow(order)));
  section.append(list);
  return section;
}

function createDetail(label, value) {
  const row = el('div', 'account-detail');
  row.append(el('dt', '', label), el('dd', '', value || '-'));
  return row;
}

function createProfile(user) {
  const section = el('section', 'account-card');
  section.id = 'account-profile';
  const title = createSectionTitle('h2', 'account-profile', 'Profile');
  section.setAttribute('aria-labelledby', title.id);

  const details = el('dl', 'account-details');
  details.append(
    createDetail('Name', user.address?.name || user.username),
    createDetail('Email', user.email),
    createDetail('Phone', user.address?.phone),
  );

  section.append(title, details);
  return section;
}

function createAddresses(address) {
  const section = el('section', 'account-card');
  section.id = 'account-addresses';
  const title = createSectionTitle('h2', 'account-addresses', 'Addresses');
  section.setAttribute('aria-labelledby', title.id);
  section.append(title);

  if (!address) {
    section.append(el('p', 'account-empty', 'No saved addresses.'));
    return section;
  }
   
  const body = el('address', 'account-address');
  body.append(el('strong', '', address.name));
  (address.lines || []).forEach((line) => body.append(el('span', '', line)));
  if (address.phone) body.append(el('span', '', address.phone));
  section.append(body);
  return section;
}

function createFavouriteFallback() {
  const fallback = el('span', 'account-favourite-image-fallback');
  fallback.setAttribute('role', 'img');
  fallback.setAttribute('aria-label', 'Product image unavailable');
  fallback.style.setProperty('--account-fallback-icon', `url("${PRODUCT_FALLBACK_IMAGE}")`);
  return fallback;
}

function createFavouriteCard(product) {
  const item = el('li', 'account-favourite-card');

  const link = el('a', 'account-favourite-link');
  // Favourites saved before slugs were stored fall back to their category page.
  if (product.slug) {
    link.href = getProductUrl(product.slug);
  } else if (product.category) {
    link.href = getCategoryUrl(product.category);
  }

  const media = el('div', 'account-favourite-media');
  if (product.image) {
    const image = el('img', 'account-favourite-image');
    image.src = product.image;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      image.replaceWith(createFavouriteFallback());
    }, { once: true });
    media.append(image);
  } else {
    media.append(createFavouriteFallback());
  }
  link.append(media);

  const content = el('div', 'account-favourite-content');
  if (product.brand) content.append(el('p', 'account-favourite-brand', product.brand));

  const name = [product.title, product.color].filter(Boolean).join(' ') || String(product.id);
  content.append(el('h3', 'account-favourite-name', name));


  if (product.price) {
    const currency = product.currency || 'INR';
    const pricing = el('div', 'account-favourite-pricing');
    pricing.append(el('span', 'account-favourite-price', formatPrice(product.price, currency)));
    if (product['original-price']) {
      pricing.append(el('del', '', formatPrice(product['original-price'], currency)));
    }
    if (product.discount) {
      pricing.append(el('span', 'account-favourite-discount', `(${product.discount}% OFF)`));
    }
    content.append(pricing);
  }

  link.append(content);
  item.append(link);
  return item;
}

function createFavourites(favorites) {
  const section = el('section', 'account-card');
  section.id = 'account-favourite';
  const title = createSectionTitle('h2', 'account-favourite', 'Favourites');
  section.setAttribute('aria-labelledby', title.id);
  section.append(title);

  if (!favorites.length) {
    section.append(el('p', 'account-empty', 'You have not saved any favourites yet.'));
    return section;
  }

  const list = el('ul', 'account-favourites-list');
  favorites.forEach((product) => list.append(createFavouriteCard(product)));
  section.append(list);
  return section;
}

const SECTION_BUILDERS = {
  overview: (user) => [createOverview(user), createOrders(user.orders)],
  orders: (user) => [createOrders(user.orders)],
  favourite: (user) => [createFavourites(user.favorites)],
  profile: (user) => [createProfile(user)],
  addresses: (user) => [createAddresses(user.address)],
};

function renderSection(main, nav, key) {
  main.replaceChildren(...SECTION_BUILDERS[key](getUser()));
  nav.querySelectorAll('a').forEach((link) => {
    const isCurrent = new URL(link.href, window.location.origin).searchParams.get('type') === key;
    if (isCurrent) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

export default function decorate(block) {
  const user = getUser();
  const current = getCurrentSection();
  block.textContent = '';

  const main = el('div', 'account-main');
  main.append(...SECTION_BUILDERS[current](user));

  const sidebar = createSidebar(user, current);
  const nav = sidebar.querySelector('.account-nav');
  nav.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;

    event.preventDefault();
    const { pathname, search } = new URL(link.href, window.location.origin);
    const key = new URLSearchParams(search).get('type');
    if (window.location.pathname + window.location.search === pathname + search) return;

    window.history.pushState({}, '', `${pathname}${search}`);
    renderSection(main, nav, key);
  });

  window.addEventListener('popstate', () => {
    if (window.location.pathname !== BASE_PATH) return;
    renderSection(main, nav, getCurrentSection());
  });

  block.append(sidebar, main);
}
