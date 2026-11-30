import { getUser, saveUser } from './user-store.js';

const EVENT = 'cart:change';
let items = [];

export function readStoredCart() {
  return getUser().cart;
}

// The cart lives inside the single `user` entry in localStorage.
function persist() {
  const user = getUser();

  user.cart = items.map(({
    id, name, image, price, mrp, stock, attributes, quantity, selected,
  }) => ({
    id, name, image, price, mrp, stock, attributes, quantity, selected,
  }));
  saveUser(user);
}

// Adds one unit of a product variant, or increments it when it is already in the cart.
export function addToCart(product) {
  const user = getUser();
  const existing = user.cart.find((item) => String(item.id) === String(product.id));

  if (existing) {
    Object.assign(existing, product, { quantity: existing.quantity + 1, selected: true });
  } else {
    user.cart.push({ ...product, quantity: 1, selected: true });
  }

  saveUser(user);
}

export function setCartItems(next) {
  items = next;
  persist();
  document.dispatchEvent(new CustomEvent(EVENT));
}

// Buy now orders only this product: other cart items are kept but deselected.
export function buyNow(product) {
  const user = getUser();
  const cart = user.cart.map((item) => ({ ...item, selected: false }));
  const existing = cart.find((item) => String(item.id) === String(product.id));

  if (existing) {
    Object.assign(existing, product, { quantity: 1, selected: true });
  } else {
    cart.push({ ...product, quantity: 1, selected: true });
  }

  user.cart = cart;
  saveUser(user);
}


export function getCartItems() {
  return items;
}

export function onCartChange(handler) {
  document.addEventListener(EVENT, handler);
}

export function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 2,
  }).format(value);
}

export function getTotals() {
  const selected = items.filter((item) => item.selected);
  return {
    count: selected.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: selected.reduce((sum, item) => sum + item.price * item.quantity, 0),
  };
}

// Drops the items that were just ordered, keeping any unselected ones in the cart.
export function removeSelectedFromStoredCart() {
  items = readStoredCart().filter((item) => item.selected === false);
  persist();
  document.dispatchEvent(new CustomEvent(EVENT));
}
