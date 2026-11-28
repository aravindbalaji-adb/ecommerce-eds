import { loadCSS } from './aem.js';
import decorateBreadcrumbs from '../blocks/breadcrumbs/breadcrumbs.js';

/**
 * Builds a Breadcrumbs block from data and decorates it with the
 * existing breadcrumbs block, so there is one breadcrumb implementation.
 *
 * @param {Array<{label: string, href?: string}>} items Crumbs; the last one is the current page
 * @returns {HTMLElement}
 */
export default function createBreadcrumb(items) {
  const block = document.createElement('div');
  const list = document.createElement('ul');

  block.className = 'breadcrumbs block';
  block.dataset.blockName = 'breadcrumbs';

  items.forEach(({ label, href }) => {
    const item = document.createElement('li');

    if (href) {
      const link = document.createElement('a');

      link.href = href;
      link.textContent = label;
      item.append(link);
    } else {
      item.textContent = label;
    }

    list.append(item);
  });

  block.append(list);
  decorateBreadcrumbs(block);
  loadCSS(`${window.hlx?.codeBasePath || ''}/blocks/breadcrumbs/breadcrumbs.css`);

  return block;
}
