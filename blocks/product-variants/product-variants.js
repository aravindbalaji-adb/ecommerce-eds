import { getTableRows, getCellSource } from '../../scripts/product-table.js';
import { setSelectedVariant } from '../../scripts/product-state.js';
import { getPageMeta } from '../../scripts/seo.js';
import { normalizeValue, toAmount } from '../../scripts/product-utils.js';

const HEADER_TYPE = normalizeValue('Variant Type');

function readVariants(block) {
  return getTableRows(block)
    .map(([type, id, label, price, stock, image]) => ({
      type: type?.textContent.trim() || '',
      sku: id?.textContent.trim() || '',
      label: label?.textContent.trim() || '',
      price: toAmount(price?.textContent),
      stock: stock?.textContent.trim() || '',
      image: image ? getCellSource(image) : '',
    }))
    .filter((variant) => variant.sku && normalizeValue(variant.type) !== HEADER_TYPE);
}

function createOption(variant) {
  const item = document.createElement('li');
  const button = document.createElement('button');
  const name = variant.label || variant.sku;
  const text = document.createElement('span');

  item.className = 'product-variants-item';
  button.type = 'button';
  button.className = 'product-variants-option';
  button.dataset.sku = variant.sku;
  button.title = name;
  text.className = 'product-variants-option-label';
  text.textContent = name;
  button.append(text);

  if (variant.image) {
    const image = document.createElement('img');

    image.src = variant.image;
    image.alt = '';
    image.loading = 'lazy';
    image.addEventListener('error', () => {
      image.remove();
      button.classList.add('is-text');
    });
    button.prepend(image);
  } else {
    button.classList.add('is-text');
  }

  item.append(button);

  return { item, button };
}

/**
 * Product Variants block. Each authored row is:
 * variant type | variant ID | label | price | stock | image
 *
 * Options are grouped by type. Clicking an option publishes it through
 * setSelectedVariant, which the product detail and gallery blocks subscribe to.
 *
 * @param {HTMLElement} block Block
 */
export default function decorate(block) {
  const variants = readVariants(block);

  block.replaceChildren();

  if (!variants.length) {
    return;
  }

  const defaultSku = getPageMeta('default-variant-id');
  const current = variants.find((variant) => variant.sku === defaultSku) || variants[0];
  const groups = new Map();

  variants.forEach((variant) => {
    if (!groups.has(variant.type)) {
      groups.set(variant.type, []);
    }

    groups.get(variant.type).push(variant);
  });

  const picked = new Map();
  const rendered = new Map();
  const wrapper = document.createElement('div');

  wrapper.className = 'product-variants-groups';

  groups.forEach((items, type) => {
    const group = document.createElement('div');
    const heading = document.createElement('p');
    const name = document.createElement('strong');
    const value = document.createElement('span');
    const list = document.createElement('ul');
    const options = items.map((variant) => {
      const option = createOption(variant);

      list.append(option.item);

      return { variant, button: option.button };
    });

    picked.set(type, items.find((variant) => variant.sku === current.sku) || items[0]);
    group.className = 'product-variants-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', type);
    heading.className = 'product-variants-heading';
    name.textContent = type;
    value.className = 'product-variants-value';
    list.className = 'product-variants-list';
    heading.append(name, value);
    group.append(heading, list);
    wrapper.append(group);
    rendered.set(type, { options, value });

    options.forEach(({ variant, button }) => {
      button.addEventListener('click', () => {
        picked.set(type, variant);
        render();
        setSelectedVariant(variant);
      });
    });
  });

  function render() {
    rendered.forEach(({ options, value }, type) => {
      const selected = picked.get(type);

      options.forEach(({ variant, button }) => {
        button.setAttribute('aria-pressed', String(variant.sku === selected.sku));
      });
      value.textContent = selected.label || selected.sku;
    });
  }

  render();
  block.append(wrapper);
  setSelectedVariant(current);
}
