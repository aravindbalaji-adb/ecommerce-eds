import { createButton } from '../button/button.js';
import { formatCurrency, readStoredCart, removeSelectedFromStoredCart } from '../../scripts/cart-state.js';
import { addOrder, getUser, saveUser } from '../../scripts/user-store.js';
import showToast from '../../scripts/toast.js';

// Scan & Pay is hidden temporarily; set to true to show the QR option again.
const SCAN_PAY_ENABLED = false;
const ACCOUNT_URL = '/account?type=overview';
const ORDER_REDIRECT_DELAY = 1500;

// Address comes from the single `user` entry; the default is seeded on first visit.
function getAddress() {
  const user = getUser();
  if (!window.localStorage.getItem('user')) saveUser(user);
  return user.address;
}

const DEFAULT_CONFIG = {
  title: 'Checkout Summary',
  'tax-rate': '18',
  'address-title': 'Delivery Address',
  'payment-title': 'Select Payment Method',
  'scan-pay-label': 'Scan & Pay',
  'scan-pay-description': '',
  'upi-id': '',
  'qr-code': '',
  'cash-pay-label': 'Cash Pay',
  'cash-pay-description': '',
  'order-summary-title': 'Order Summary',
  'subtotal-label': 'Subtotal',
  'tax-label': 'Estimated Tax',
  'total-label': 'Total Amount',
  'place-order-label': 'Place Order',
  'secure-payment-text': '',
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Authored as key | value rows; a link or image cell keeps its URL
function readConfig(block) {
  const config = { ...DEFAULT_CONFIG };
  block.querySelectorAll(':scope > div').forEach((row) => {
    const [keyCell, valueCell] = [...row.children];
    const key = keyCell?.textContent.trim().toLowerCase();
    const value = valueCell?.querySelector('a[href]')?.getAttribute('href')
      || valueCell?.querySelector('img')?.getAttribute('src')
      || valueCell?.textContent.trim();
    if (key && value) config[key] = value;
  });
  return config;
}

function createAddress(config, address) {
  const section = el('section', 'checkout-card checkout-address');
  const heading = el('h2', 'checkout-card-title', config['address-title']);
  heading.id = 'checkout-address-title';
  section.setAttribute('aria-labelledby', heading.id);

  const body = el('address', 'checkout-address-body');
  body.append(el('strong', '', address.name));
  (address.lines || []).forEach((line) => body.append(el('span', '', line)));
  if (address.phone) body.append(el('span', '', address.phone));

  section.append(heading, body);
  return section;
}

function createOption({
  id, label, description, panel,
}) {
  const option = el('div', 'checkout-option');
  const input = el('input', 'checkout-option-input');
  input.type = 'radio';
  input.name = 'payment-method';
  input.id = id;
  input.value = id;

  const text = el('label', 'checkout-option-label');
  text.htmlFor = id;
  text.append(el('span', 'checkout-option-name', label));
  if (description) text.append(el('span', 'checkout-option-desc', description));

  option.append(input, text);
  if (panel) {
    panel.id = `${id}-panel`;
    input.setAttribute('aria-controls', panel.id);
    option.append(panel);
  }
  return { option, input };
}

function createQrPanel(config) {
  const panel = el('div', 'checkout-qr');
  panel.hidden = true;
  if (config['qr-code']) {
    const img = el('img', 'checkout-qr-image');
    img.src = config['qr-code'];
    img.alt = `QR code to pay${config['upi-id'] ? ` ${config['upi-id']}` : ''}`;
    img.width = 192;
    img.height = 192;
    img.loading = 'lazy';
    panel.append(img);
  }
  if (config['upi-id']) {
    const upi = el('p', 'checkout-qr-upi', 'UPI ID: ');
    upi.append(el('strong', '', config['upi-id']));
    panel.append(upi);
  }
  return panel;
}

function createPayment(config, onSelect) {
  const fieldset = el('fieldset', 'checkout-card checkout-payment');
  fieldset.append(el('legend', 'checkout-card-title', config['payment-title']));

  const cash = createOption({
    id: 'cash-pay',
    label: config['cash-pay-label'],
    description: config['cash-pay-description'],
  });
  const options = [cash];

  if (SCAN_PAY_ENABLED) {
    const qrPanel = createQrPanel(config);
    const scan = createOption({
      id: 'scan-pay',
      label: config['scan-pay-label'],
      description: config['scan-pay-description'],
      panel: qrPanel,
    });
    options.unshift(scan);
    fieldset.addEventListener('change', () => {
      qrPanel.hidden = !scan.input.checked;
    });
  }

  fieldset.addEventListener('change', () => {
    const selected = options.find(({ input }) => input.checked);
    options.forEach(({ option, input }) => option.classList.toggle('selected', input === selected?.input));
    onSelect(selected?.input.value || '');
  });

  cash.input.checked = true;
  cash.option.classList.add('selected');

  fieldset.append(...options.map(({ option }) => option));
  return fieldset;
}

function createSummary(config, items) {
  const aside = el('aside', 'checkout-card checkout-order');
  const heading = el('h2', 'checkout-card-title', config['order-summary-title']);
  heading.id = 'checkout-order-title';
  aside.setAttribute('aria-labelledby', heading.id);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(subtotal * (parseFloat(config['tax-rate']) || 0) / 100);

  const list = el('ul', 'checkout-order-items');
  items.forEach((item) => {
    const li = el('li', 'checkout-order-item');
    li.append(
      el('span', '', `${item.name} × ${item.quantity}`),
      el('span', '', formatCurrency(item.price * item.quantity)),
    );
    list.append(li);
  });

  const rows = el('dl', 'checkout-order-rows');
  const row = (label, value, className = '') => {
    const wrap = el('div', `checkout-order-row ${className}`.trim());
    wrap.append(el('dt', '', label), el('dd', '', formatCurrency(value)));
    rows.append(wrap);
  };
  row(config['subtotal-label'], subtotal);
  row(config['tax-label'], tax);
  row(config['total-label'], subtotal + tax, 'checkout-order-total');

  const { wrapper, button } = createButton({
    href: '#',
    label: config['place-order-label'],
    color: 'success',
    variant: 'contained',
    size: 'md',
    fullWidth: true,
  });  
  
  button.setAttribute('aria-disabled', 'true');

  const status = el('p', 'checkout-status');
  status.setAttribute('role', 'status');

  aside.append(heading, list, rows, wrapper, status);
  if (config['secure-payment-text']) {
    aside.append(el('p', 'checkout-secure', config['secure-payment-text']));
  }
  return {
    aside, button, status, subtotal, tax, total: subtotal + tax,
  };
}

export default function decorate(block) {
  const config = readConfig(block);
  block.textContent = '';
  const items = readStoredCart().filter((item) => item.selected !== false && item.price > 0);

  let method = 'cash-pay';
  let placed = false;
  const summary = createSummary(config, items);
  summary.button.removeAttribute('aria-disabled');
  const payment = createPayment(config, (value) => {
    method = value;
    summary.button.removeAttribute('aria-disabled');
    summary.status.textContent = '';
  });
  const address = getAddress();

  summary.button.addEventListener('click', (event) => {
    event.preventDefault();
    if (placed) return;
    if (!method) {
      summary.status.textContent = `${config['payment-title']}.`;
      return;
    }
    if (!items.length) {
      showToast('Your cart is empty. Add items before placing an order.', { type: 'error' });
      return;
    }

    const now = new Date();
    const existing = new Set(getUser().orders.map((order) => order.id));
    let id;
    do {
      id = `ORD_ID_${Math.floor(1000 + Math.random() * 9000)}`;
    } while (existing.has(id));

    addOrder({
      id,
      date: now.toISOString(),
      status: 'Placed',
      paymentMethod: method === 'scan-pay' ? config['scan-pay-label'] : config['cash-pay-label'],
      items: items.map(({
        id, name, price, quantity,
      }) => ({
        id, name, price, quantity,
      })),
      subtotal: summary.subtotal,
      tax: summary.tax,
      total: summary.total,
      address,
    });
    removeSelectedFromStoredCart();

    placed = true;
    summary.button.setAttribute('aria-disabled', 'true');
    showToast('Your order has been placed successfully!');
    window.setTimeout(() => {
      window.location.assign(ACCOUNT_URL);
    }, ORDER_REDIRECT_DELAY);
  });

  const main = el('div', 'checkout-main');
  main.append(createAddress(config, address), payment);
  block.append(el('h1', 'checkout-title', config.title), main, summary.aside);
}
