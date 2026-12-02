import { TRASH_ICON } from '../../scripts/svg.js';
import {
  formatCurrency, readStoredCart, setCartItems,
} from '../../scripts/cart-state.js';
import getCommercePlaceholders from '../../scripts/commerce-placeholders.js';

const DEFAULT_CONFIG = {
  'empty-message': 'Your cart is empty.',
  'continue-shopping-label': 'Continue Shopping',
  'continue-shopping-url': '/products',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Authored as key | value rows
function readConfig(block) {
  const config = {};
  block.querySelectorAll(':scope > div').forEach((row) => {
    const [keyCell, valueCell] = [...row.children];
    const key = keyCell?.textContent.trim();
    // A link cell keeps its href; plain text uses the cell text
    const value = valueCell?.querySelector('a[href]')?.getAttribute('href')
      || valueCell?.querySelector('img')?.getAttribute('src')
      || valueCell?.textContent.trim();
    if (key && value) config[key.toLowerCase()] = value;
  });
  return config;
}

// ?add=<product id>&qty=<n> adds a product; the params are then removed so a refresh doesn't re-add
function applyQueryParams(stored) {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('add');
  if (!id) return stored;

  const qty = Math.max(1, parseInt(params.get('qty'), 10) || 1);
  const existing = stored.find((entry) => String(entry.id) === id);
  if (existing) {
    existing.quantity = (Number(existing.quantity) || 1) + qty;
    existing.selected = true;
  } else {
    stored.push({ id, quantity: qty, selected: true });
  }

  params.delete('add');
  params.delete('qty');
  const query = params.toString();
  window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
  return stored;
}

function loadItems(fallbackImage = '') {
  const stored = applyQueryParams(readStoredCart());
  return stored.map((entry) => {
    const id = String(entry.id);
    const price = Number(entry.price);
    const mrp = Number(entry.mrp);
    const quantity = Number(entry.quantity);
    return {
      id,
      name: entry.name || id,
      image: entry.image || fallbackImage,
      price: Number.isFinite(price) ? price : 0,
      mrp: Number.isFinite(mrp) ? mrp : 0,
      stock: entry.stock || '',
      delivery: '',
      attributes: Array.isArray(entry.attributes) ? entry.attributes : [],
      quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
      selected: entry.selected !== false,
    };
  });
}

function createStepper(item, change) {
  const group = el('div', 'cart-qty');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', `Quantity for ${item.name}`);

  const make = (label, symbol, delta) => {
    const btn = el('button', 'cart-qty-btn', symbol);
    btn.type = 'button';
    btn.setAttribute('aria-label', label);
    btn.addEventListener('click', () => change(delta));
    return btn;
  };

  const value = el('output', 'cart-qty-value', String(item.quantity));
  group.append(make('Decrease quantity', '−', -1), value, make('Increase quantity', '+', 1));
  return group;
}

function renderItem(item, items, render) {
  const li = el('li', 'cart-item');

  const check = el('input', 'cart-item-select');
  check.type = 'checkbox';
  check.checked = item.selected;
  check.setAttribute('aria-label', `Select ${item.name}`);
  check.addEventListener('change', () => {
    item.selected = check.checked;
    setCartItems(items);
    render();
  });

  const figure = el('figure', 'cart-item-media');
  if (item.image) {
    const img = el('img');
    img.src = item.image;
    img.alt = item.name;
    img.width = 180;
    img.height = 180;
    img.loading = 'lazy';
    figure.append(img);
  }

  const body = el('div', 'cart-item-body');
  body.append(el('h2', 'cart-item-title', item.name));
  if (item.stock) body.append(el('p', 'cart-item-stock', item.stock));
  if (item.delivery) body.append(el('p', 'cart-item-delivery', item.delivery));
  if (item.attributes.length) {
    const dl = el('dl', 'cart-item-attributes');
    item.attributes.forEach(([term, desc]) => {
      const wrap = el('div');
      wrap.append(el('dt', '', `${term}:`), el('dd', '', desc));
      dl.append(wrap);
    });
    body.append(dl);
  }

  const change = (delta) => {
    item.quantity = Math.max(1, item.quantity + delta);
    setCartItems(items);
    render();
  };
  const actions = el('div', 'cart-item-actions');
  const deleteWrapper = el('p', 'button-wrapper cart-item-delete');
  const deleteButton = el('button', 'button secondary text md icon-only');
  const deleteIcon = el('span', 'icon icon-delete');
  const deleteImage = el('img');

  deleteButton.type = 'button';
  deleteButton.title = `Delete ${item.name}`;
  deleteButton.setAttribute('aria-label', deleteButton.title);
  deleteIcon.setAttribute('aria-hidden', 'true');
  deleteImage.src = TRASH_ICON;
  deleteImage.alt = '';
  deleteImage.dataset.iconName = 'delete';
  deleteImage.width = 16;
  deleteImage.height = 16;
  deleteImage.loading = 'lazy';
  deleteIcon.append(deleteImage);
  deleteButton.append(deleteIcon);
  deleteWrapper.append(deleteButton);
  deleteButton.addEventListener('click', (event) => {
    event.preventDefault();
    items.splice(items.indexOf(item), 1);
    setCartItems(items);
    render();
  });
  actions.append(createStepper(item, change), deleteWrapper);
  body.append(actions);

  const price = el('div', 'cart-item-price');
  const hasDiscount = item.price > 0 && item.mrp > item.price;
  if (hasDiscount) {
    price.append(el('p', 'cart-item-discount', `-${Math.round((1 - item.price / item.mrp) * 100)}%`));
  }
  price.append(el(
    'p',
    'cart-item-amount',
    item.price > 0 ? formatCurrency(item.price) : 'Price unavailable',
  ));
  if (hasDiscount && item.price > 0) {
    const mrp = el('p', 'cart-item-mrp', 'M.R.P.: ');
    mrp.append(el('s', '', formatCurrency(item.mrp)));
    price.append(mrp);
  }

  li.append(check, figure, body, price);
  return li;
}

export default async function decorate(block) {
  const placeholders = await getCommercePlaceholders('cart-placeholders');
  console.log("placeholders: ", placeholders);
  const config = {
    ...DEFAULT_CONFIG,
    ...placeholders,
  };
  const items = loadItems(config['fallback-image']);
  block.textContent = '';

  const header = el('header', 'cart-header');
  const toggle = el('button', 'cart-link', 'Deselect all items');
  toggle.type = 'button';
  header.append(el('h1', 'cart-title', 'Shopping Cart'), toggle);

  const priceLabel = el('p', 'cart-price-label', 'Price');
  const list = el('ul', 'cart-items');
  list.setAttribute('aria-label', 'Cart items');
  const empty = el('div', 'cart-empty');
  const continueLink = el('a', 'cart-link', config['continue-shopping-label']);
  continueLink.href = config['continue-shopping-url'];
  if (config['empty-image']) {
    const emptyImage = el('img', 'cart-empty-image');
    emptyImage.src = config['empty-image'];
    emptyImage.alt = '';
    emptyImage.loading = 'lazy';
    empty.append(emptyImage);
  }
  empty.append(el('p', '', config['empty-message']), continueLink);

  function render() {
    list.replaceChildren(...items.map((item) => renderItem(item, items, render)));
    const hasItems = items.length > 0;
    list.hidden = !hasItems;
    priceLabel.hidden = !hasItems;
    toggle.hidden = !hasItems;
    empty.hidden = hasItems;
    toggle.textContent = items.every((item) => item.selected) ? 'Deselect all items' : 'Select all items';
  }

  toggle.addEventListener('click', () => {
    const selectAll = !items.every((item) => item.selected);
    items.forEach((item) => { item.selected = selectAll; });
    setCartItems(items);
    render();
  });

  block.append(header, priceLabel, list, empty);
  setCartItems(items);
  render();
}
