const STORAGE_KEY = 'user';

const DEFAULT_USER = {
  username: 'Aravind',
  email: 'aravind@gmail.com',
  address: {
    name: 'Aravind Balaji',
    lines: [
      'Door No 3, Nallathambi Main St, Meenakshi Nagar',
      'Villapuram, Madurai 12',
      'MADURAI, TAMIL NADU, 625012',
      'India',
    ],
    phone: '+91 6381127676',
  },
  cart: [],
  orders: [],
  favorites: [],
};

/**
 * Reads the single `user` entry from localStorage (profile, address, cart,
 * orders and favorites), filling in any missing fields with defaults.
 *
 * @returns {{username: string, email: string, address: Object, cart: Object[],
 *   orders: Array, favorites: Object[]}}
 */
export function getUser() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));

    return {
      ...DEFAULT_USER,
      ...(stored && typeof stored === 'object' ? stored : {}),
      username: stored?.username || DEFAULT_USER.username,
      email: stored?.email || DEFAULT_USER.email,
      address: stored?.address && typeof stored.address === 'object'
        ? stored.address : DEFAULT_USER.address,
      cart: Array.isArray(stored?.cart) ? stored.cart : [],
      orders: Array.isArray(stored?.orders) ? stored.orders : [],
      favorites: Array.isArray(stored?.favorites) ? stored.favorites : [],
    };
  } catch (error) {
    return { ...DEFAULT_USER };
  }
}

export function saveUser(user) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    document.dispatchEvent(new CustomEvent('user:change'));
  } catch (error) {
    // Storage can be unavailable (private mode, quota); the UI state still works.
  }
}

/**
 * @param {string} id Product id
 * @returns {boolean}
 */
export function isFavorite(id) {
  return getUser().favorites.some((item) => String(item.id) === String(id));
}

/**
 * Adds or removes a product from the user's favorites.
 *
 * @param {Object} product Product to store, e.g. { id, title, ... }
 * @param {boolean} favorite Whether the product should be a favorite
 */
export function setFavorite(product, favorite) {
  const user = getUser();
  const others = user.favorites.filter((item) => String(item.id) !== String(product.id));

  user.favorites = favorite ? [...others, product] : others;
  saveUser(user);
}
  
/**
 * Prepends an order to the user's order history.
 *
 * @param {Object} order Order details
 */
export function addOrder(order) {
  const user = getUser();

  user.orders = [order, ...user.orders];
  saveUser(user);
}
