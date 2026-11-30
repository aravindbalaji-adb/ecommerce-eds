import { getTableRows } from '../../scripts/product-table.js';
import { normalizeValue } from '../../scripts/product-utils.js';

const DEFAULT_TITLE = 'Specifications';

function readSpecs(block) {
  const rows = getTableRows(block).map(([label, value]) => ({
    label: label?.textContent.trim() || '',
    value: value?.textContent.trim() || '',
  }));
  const [header, ...specs] = rows;
  const isHeader = header && normalizeValue(header.label) === 'specification';

  return {
    title: isHeader && header.label ? header.label : DEFAULT_TITLE,
    specs: (isHeader ? specs : rows).filter((spec) => spec.label && spec.value),
  };
}

/**
 * Product Specs block. Authored rows are: label | value. An optional first header row
 * (Specification | Details) provides the heading.
 *
 * @param {HTMLElement} block Block
 */
export default function decorate(block) {
  const { title, specs } = readSpecs(block);

  block.replaceChildren();

  if (!specs.length) {
    return;
  }

  const section = document.createElement('section');
  const heading = document.createElement('h2');
  const list = document.createElement('dl');

  section.className = 'product-specs-section';
  heading.className = 'product-specs-title';
  heading.textContent = title;
  list.className = 'product-specs-list';

  specs.forEach(({ label, value }) => {
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const detail = document.createElement('dd');

    row.className = 'product-specs-row';
    term.textContent = label;
    detail.textContent = value;
    row.append(term, detail);
    list.append(row);
  });

  section.append(heading, list);
  block.append(section);
}
