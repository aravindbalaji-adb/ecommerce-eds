import { getCategoryUrl } from '../../scripts/routes.js';
import { getCategoryList } from '../../scripts/query-index-helper.js';

const SCROLL_TOLERANCE = 2;
const MIN_SCROLL_AMOUNT = 200;
const SCROLL_RATIO = 0.75;

/**
 * Converts a text value into a URL-safe slug.
 * Small Appliances -> small-appliances
 *
 * @param {string} value Text value
 * @returns {string}  
 */
function toSlug(value = '') {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Checks whether a sheet value represents "true" (TRUE, true, 1, yes).
 * A missing value is treated as enabled.
 *
 * @param {string|boolean|undefined} value Sheet value
 * @returns {boolean}
 */
function isEnabled(value) {
  if (value === undefined || value === null || value === '') {
    return true;
  }

  return ['true', '1', 'yes'].includes(String(value).trim().toLowerCase());
}

/**
 * Sorts categories by the numeric "sort-order" column.
 *
 * @param {Object} first Category
 * @param {Object} second Category
 * @returns {number}
 */
function compareBySortOrder(first, second) {
  const firstOrder = Number(first['sort-order']);
  const secondOrder = Number(second['sort-order']);

  return (Number.isNaN(firstOrder) ? Infinity : firstOrder)
    - (Number.isNaN(secondOrder) ? Infinity : secondOrder);
}

/**
 * Creates a category item link.
 *
 * @param {Object} category Category data
 * @returns {HTMLLIElement|null}
 */
function createCategoryItem(category) {
  const {
    id,
    name = '',
    slug = '',
    'image-url': imageUrlValue = '',
    link = '',
    'image-alt': imageAlt = '',
  } = category;

  const categoryName = String(name).trim();
  const imageUrl = String(imageUrlValue).trim();

  // Ignore non-category rows if the endpoint includes any.
  if (!categoryName) {
    return null;
  }

  const authoredLink = String(link).trim();
  const categorySlug = toSlug(slug || categoryName);
  const categoryUrl = authoredLink
    ? authoredLink.replace(/^\/category(?=\/|$)/, '/pages/category')
    : getCategoryUrl(categorySlug);

  const item = document.createElement('li');

  item.className = 'category-item';

  const wrapper = document.createElement('p');
  const button = document.createElement('a');

  wrapper.className = 'button-wrapper';
  button.className = 'button secondary text md';
  button.href = categoryUrl;
  button.title = imageAlt || categoryName || 'Category';

  if (imageUrl) {
    const icon = document.createElement('span');
    const image = document.createElement('img');

    icon.className = 'icon';
    icon.setAttribute('aria-hidden', 'true');
    image.src = imageUrl;
    image.alt = '';
    image.loading = 'lazy';
    icon.append(image);
    button.append(icon);
  }

  const label = document.createElement('span');
  label.className = 'button-label';
  label.textContent = categoryName;
  button.append(label);
  wrapper.append(button);

  if (id !== undefined && id !== null && id !== '') {
    const categoryId = String(id);

    item.dataset.categoryId = categoryId;
    button.dataset.categoryId = categoryId;
  }

  // Open the category listing page in a new tab.
  button.target = '_blank';
  button.rel = 'noopener noreferrer';

  item.append(wrapper);

  return item;
}

/**
 * Creates the previous/next arrow SVG.
 *
 * @param {'previous'|'next'} direction Direction
 * @returns {SVGSVGElement}
 */
function createNavigationIcon(direction) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'path');

  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  path.setAttribute('d', direction === 'previous' ? 'M15 18 9 12l6-6' : 'm9 18 6-6-6-6');

  svg.append(path);

  return svg;
}

/**
 * Creates a previous/next icon-only Button.
 *
 * @param {'previous'|'next'} direction Direction
 * @param {string} label Accessible label
 * @returns {{wrapper: HTMLParagraphElement, button: HTMLButtonElement}}
 */
function createNavigationButton(direction, label) {
  const wrapper = document.createElement('p');
  const button = document.createElement('button');
  const icon = document.createElement('span');

  wrapper.className = 'button-wrapper';
  button.type = 'button';
  button.className = `button secondary text md icon-only ${direction}`;
  button.title = label;
  button.setAttribute('aria-label', label);
  icon.className = 'icon';
  icon.append(createNavigationIcon(direction));
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);

  wrapper.append(button);

  return { wrapper, button };
}


/**
 * Fetches enabled category data, ordered by "sort-order".
 *
 * @param {string} source JSON endpoint
 * @returns {Promise<Object[]>}
 */
console.log("enter category   ");
async function fetchCategories(source) {
  try {
    const data = await getCategoryList(source);

    return data
      .filter((item) => (!item.path || /^\/(?:pages\/)?category\/[^/]+\/?$/.test(item.path))
        && String(item.name || '').trim()
        && isEnabled(item.enabled))
      .sort(compareBySortOrder);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to load category data.', error);

    return [];
  }
}
 
/**
 * Checks horizontal overflow.
 *
 * @param {HTMLElement} list Category list
 * @returns {boolean}
 */
function hasOverflow(list) {
  return list.scrollWidth > list.clientWidth + SCROLL_TOLERANCE;
}

/**
 * Sets the disabled state on an anchor-based Button.
 *
 * @param {HTMLButtonElement} button Button
 * @param {boolean} disabled Disabled state
 */
function setDisabled(button, disabled) {
  button.disabled = disabled;
  button.tabIndex = disabled ? -1 : 0;
}

/**
 * Updates previous/next state.
 *
 * @param {HTMLElement} list Category list
 * @param {Object} previous Previous control
 * @param {Object} next Next control
 */
function updateNavigation(list, previous, next) {
  const maxScroll = Math.max(0, list.scrollWidth - list.clientWidth);
  const overflowing = hasOverflow(list);
  const atStart = list.scrollLeft <= SCROLL_TOLERANCE;
  const atEnd = list.scrollLeft >= maxScroll - SCROLL_TOLERANCE;

  setDisabled(previous.button, !overflowing || atStart);
  setDisabled(next.button, !overflowing || atEnd);

  previous.wrapper.hidden = !overflowing;
  next.wrapper.hidden = !overflowing;
}

/**
 * Scrolls the category list.
 *
 * @param {HTMLElement} list Category list
 * @param {'previous'|'next'} direction Direction
 */
function scrollCategories(list, direction) {
  const scrollAmount = Math.max(MIN_SCROLL_AMOUNT, list.clientWidth * SCROLL_RATIO);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  list.scrollBy({
    left: direction === 'previous' ? -scrollAmount : scrollAmount,
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}

/**
 * Adds the scroll action to a navigation button.
 *
 * @param {HTMLButtonElement} button Button
 * @param {HTMLElement} list Category list
 * @param {'previous'|'next'} direction Direction
 */
function addNavigationAction(button, list, direction) {
  button.addEventListener('click', (event) => {
    event.preventDefault();

    if (button.disabled) {
      return;
    }

    scrollCategories(list, direction);
  });
}

/**
 * Renders the empty state.
 *
 * @param {HTMLElement} block Category block
 */
function renderEmptyState(block) {
  const message = document.createElement('p');

  message.textContent = 'No categories available.';

  block.replaceChildren(message);
}

/**
 * Decorates the Category block.
 *
 * @param {HTMLElement} block Category block
 */
export default async function decorate(block) {
  console.log("block: ", block);
  console.log("block:category ---><< ", block);
  const source = block.querySelector('a[href]')?.getAttribute('href')?.trim();

  if (!source) {
    // eslint-disable-next-line no-console
    console.error('Category block is missing its category-list URL.');
    renderEmptyState(block);
    return;
  }

  const categories = await fetchCategories(source);

  if (!categories.length) {
    renderEmptyState(block);
    return;
  }

  const navigation = document.createElement('nav');

  navigation.className = 'category-wrapper';
  navigation.setAttribute('aria-label', 'Product categories');

  const previous = createNavigationButton('previous', 'Previous categories');
  const next = createNavigationButton('next', 'Next categories');
  const list = document.createElement('ul');

  list.className = 'category-list';

  categories.forEach((category) => {
    const item = createCategoryItem(category);

    if (item) {
      list.append(item);
    }
  });

  if (!list.children.length) {
    renderEmptyState(block);
    return;
  }

  addNavigationAction(previous.button, list, 'previous');
  addNavigationAction(next.button, list, 'next');

  navigation.append(previous.wrapper, list, next.wrapper);
  block.replaceChildren(navigation);

  let animationFrame;

  const update = () => {
    window.cancelAnimationFrame(animationFrame);
    animationFrame = window.requestAnimationFrame(() => {
      updateNavigation(list, previous, next);
    });
  };

  list.addEventListener('scroll', update, { passive: true });

  if ('ResizeObserver' in window) {
    new ResizeObserver(update).observe(navigation);
  } else {
    window.addEventListener('resize', update, { passive: true });
  }

  update();
}
