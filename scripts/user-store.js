const STORAGE_KEY = 'user';

const DEFAULT_USER = {
  username: 'Aravind',
  email: 'aravind@gmail.com',
  orders: [],
  favorites: [],
};

/**
 * Reads the user from localStorage, filling in any missing fields.
 *
 * @returns {{username: string, email: string, orders: Array, favorites: Object[]}}
 */
export function getUser() {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));

    return {
      ...DEFAULT_USER,
      ...(stored && typeof stored === 'object' ? stored : {}),
      username: stored?.username || DEFAULT_USER.username,
      email: stored?.email || DEFAULT_USER.email,
      orders: Array.isArray(stored?.orders) ? stored.orders : [],
      favorites: Array.isArray(stored?.favorites) ? stored.favorites : [],
    };
  } catch (error) {
    return { ...DEFAULT_USER };
  }
}

function saveUser(user) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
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
  