import { CHEVRON_RIGHT_ICON } from '../../scripts/svg.js';
import { getTableRows, getCellSource } from '../../scripts/product-table.js';
import { normalizeValue } from '../../scripts/product-utils.js';

const HEADER_LABELS = ['label', 'highlight'];
const HEADER_VALUES = ['description', 'value'];
const TITLE = 'Product highlights';

function isHeaderRow(label, value) {
  return HEADER_LABELS.includes(normalizeValue(label)) && HEADER_VALUES.includes(normalizeValue(value));
}

function readHighlights(block) {
  return getTableRows(block)
    .map(([label, value, icon]) => ({
      label: label?.textContent.trim() || '',
      value: value?.textContent.trim() || '',
      icon: icon ? getCellSource(icon) : '',
    }))
    .filter((row) => row.value && !isHeaderRow(row.label, row.value));
}

function createItem({ label, value, icon }) {
  const item = document.createElement('li');
  const text = document.createElement('span');

  item.className = 'product-highlights-item';
  text.className = 'product-highlights-text';
  text.textContent = value;

  if (label) {
    text.title = label;
  }

  if (icon) {
    const iconBox = document.createElement('span');
    const image = document.createElement('img');

    iconBox.className = 'product-highlights-icon';
    iconBox.setAttribute('aria-hidden', 'true');
    image.src = icon;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => iconBox.remove());
    iconBox.append(image);
    item.append(iconBox);
  }

  item.append(text);

  return item;
}

/**
 * Product Highlights block. Authored rows are: label | value | icon (optional).
 *
 * @param {HTMLElement} block Block
 */
export default function decorate(block) {
  const highlights = readHighlights(block);

  block.replaceChildren();

  if (!highlights.length) {
    return;
  }

  const section = document.createElement('section');
  const header = document.createElement('div');
  const title = document.createElement('h2');
  const toggle = document.createElement('button');
  const list = document.createElement('ul');
  const listId = `product-highlights-list-${Math.random().toString(36).slice(2, 8)}`;

  section.className = 'product-highlights-section';
  header.className = 'product-highlights-header';
  title.className = 'product-highlights-title';
  title.textContent = TITLE;
  toggle.type = 'button';
  toggle.className = 'product-highlights-toggle';
  toggle.style.setProperty('--product-highlights-chevron', `url("${CHEVRON_RIGHT_ICON}")`);
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-controls', listId);
  toggle.setAttribute('aria-label', `Toggle ${TITLE.toLowerCase()}`);
  list.id = listId;
  list.className = 'product-highlights-list';

  toggle.addEventListener('click', () => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true';

    toggle.setAttribute('aria-expanded', String(!expanded));
    list.hidden = expanded;
  });

  header.append(title, toggle);
  list.append(...highlights.map(createItem));
  section.append(header, list);
  block.append(section);
}
