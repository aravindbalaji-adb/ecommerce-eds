import { formatCurrency, getTotals, onCartChange } from '../../scripts/cart-state.js';
import getCommercePlaceholders from '../../scripts/commerce-placeholders.js';

const DEFAULT_CONFIG = {
  title: 'Order Summary',
  'subtotal-label': 'Subtotal',
  'shipping-label': 'Shipping',
  'total-label': 'Total',
  'checkout-label': 'Proceed to Buy',
  'checkout-url': '/checkout',
};

function readConfig(block) {
  const config = {};
  block.querySelectorAll(':scope > div').forEach((row) => {
    const [key, value] = [...row.children].map((cell) => cell.textContent.trim());
    if (key && value) config[key.toLowerCase()] = value;
  });
  return config;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export default async function decorate(block) {
  const placeholders = await getCommercePlaceholders('cart-placeholders');
  const config = {
    ...DEFAULT_CONFIG,
    ...placeholders,
    title:placeholders['cart-summary-title']
  };
  block.textContent = '';
  block.setAttribute('role', 'complementary');
  block.setAttribute('aria-labelledby', 'cart-summary-heading');

  const heading = el('h2', 'cart-summary-heading', config.title);
  heading.id = 'cart-summary-heading';
  const headingRow = el('div', 'cart-summary-heading-row');
  const favourites = el('a', 'cart-summary-favourites');
  const favouritesIcon = el('img');
  favourites.href = '/account?type=favourite';
  favourites.setAttribute('aria-label', 'View favourites');
  favourites.title = 'View favourites';
  favouritesIcon.src = '/icons/favourite.svg';
  favouritesIcon.alt = '';
  favouritesIcon.width = 24;
  favouritesIcon.height = 24;
  favouritesIcon.setAttribute('aria-hidden', 'true');
  favourites.append(favouritesIcon);
  headingRow.append(heading, favourites);

  const rows = el('dl', 'cart-summary-rows');
  rows.setAttribute('aria-live', 'polite');
  const row = (label, className) => {
    const wrap = el('div', `cart-summary-row ${className}`);
    const value = el('dd');
    wrap.append(el('dt', '', label), value);
    rows.append(wrap);
    return value;
  };
  const subtotalValue = row(config['subtotal-label'], '');
  const shippingValue = row(config['shipping-label'], '');
  const totalValue = row(config['total-label'], 'cart-summary-total');

  const checkoutWrapper = el('p', 'button-wrapper');
  const checkout = el('a', 'button primary contained md full-width', config['checkout-label']);

  checkout.href = config['checkout-url'];
  checkout.title = config['checkout-label'];
  checkoutWrapper.append(checkout);

  function update() {
    const { count, subtotal } = getTotals();
    subtotalValue.textContent = formatCurrency(subtotal);
    shippingValue.textContent = 'Free';
    totalValue.textContent = formatCurrency(subtotal);
    if (count === 0) checkout.setAttribute('aria-disabled', 'true');
    else checkout.removeAttribute('aria-disabled');
  }

  checkout.addEventListener('click', (event) => {
    if (checkout.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
  checkout.addEventListener('keydown', (event) => {
    if (
      checkout.getAttribute('aria-disabled') === 'true'
      && (event.key === 'Enter' || event.key === ' ')
    ) {
      event.preventDefault();
    }
  });

  block.append(headingRow, rows, checkoutWrapper);
  onCartChange(update);
  update();
}
