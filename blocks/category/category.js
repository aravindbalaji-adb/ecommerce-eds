import { createButton } from '../button/button.js';
import { getCategoryUrl } from '../../scripts/routes.js';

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
 * Creates a category item using the existing Button structure.
 *
 * @param {Object} category Category data
 * @returns {HTMLLIElement|null}
 */
function createCategoryItem(category) {
  const {
    id,
    name = '',
    slug = '',
    image = '',
    link = '',
    'image-alt': imageAlt = '',
  } = category;

  const categoryName = String(name).trim();
  const imageUrl = String(image).trim();

  if (!categoryName && !imageUrl) {
    return null;
  }

  const categoryUrl = String(link).trim()
    || getCategoryUrl(toSlug(slug || categoryName));

  const item = document.createElement('li');

  item.className = 'category-item';

  const { wrapper, button } = createButton({
    href: categoryUrl,
    title: imageAlt || categoryName || 'Category',
    label: categoryName,
    iconSrc: imageUrl,
    color: 'secondary',
    variant: 'text',
    size: 'md',
  });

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
 * @returns {{wrapper: HTMLParagraphElement, button: HTMLAnchorElement}}
 */
function createNavigationButton(direction, label) {
  const { wrapper, button } = createButton({
    href: '#',
    title: label,
    label,
    color: 'secondary',
    variant: 'text',
    size: 'md',
    iconOnly: true,
  });

  button.classList.add(direction);

  // createButton() creates no .icon slot when iconSrc is not supplied.
  let icon = button.querySelector('.icon');

  if (!icon) {
    icon = document.createElement('span');
    icon.className = 'icon';

    button.prepend(icon);
  }

  icon.replaceChildren(createNavigationIcon(direction));
  icon.setAttribute('aria-hidden', 'true');

  return { wrapper, button };
}

/**
 * Fetches enabled category data, ordered by "sort-order".
 *
 * @param {string} url JSON endpoint
 * @returns {Promise<Object[]>}
 */
async function fetchCategories(url) {
  if (!url) {
    return [];
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      throw new Error(`Category request failed: ${response.status}`);
    }

    const json = await response.json();

    if (!Array.isArray(json.data)) {
      return [];
    }

    return json.data
      .filter((item) => isEnabled(item.enabled))
      .sort(compareBySortOrder);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Unable to load category data.', error);

    return [];
  }
}

/**
 * Gets the JSON URL from the authored block.
 *
 * @param {HTMLElement} block Category block
 * @returns {string}
 */
function getDataUrl(block) {
  const link = block.querySelector('a[href]');

  if (link?.href) {
    return link.href;
  }

  return block.textContent.trim();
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
 * @param {HTMLAnchorElement} button Button
 * @param {boolean} disabled Disabled state
 */
function setDisabled(button, disabled) {
  button.setAttribute('aria-disabled', String(disabled));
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
 * @param {HTMLAnchorElement} button Button
 * @param {HTMLElement} list Category list
 * @param {'previous'|'next'} direction Direction
 */
function addNavigationAction(button, list, direction) {
  button.addEventListener('click', (event) => {
    event.preventDefault();

    if (button.getAttribute('aria-disabled') === 'true') {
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
  const dataUrl = getDataUrl(block);

  if (!dataUrl) {
    renderEmptyState(block);
    return;
  }

  const categories = await fetchCategories(dataUrl);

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
