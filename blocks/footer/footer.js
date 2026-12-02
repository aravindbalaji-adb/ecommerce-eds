import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  // load footer as fragment
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/fragments/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) throw new Error(`Unable to load footer fragment: ${footerPath}`);

  // decorate footer DOM
  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  // sections: brand, shop, support, social, copyright
  const [brand, shop, support, social, copy] = footer.children;
  if (brand && shop && support && social && copy) {
    brand.classList.add('footer-brand');
    social.classList.add('footer-social');
    shop.classList.add('footer-links');
    support.classList.add('footer-links');
    copy.classList.add('footer-copy');

    const columns = document.createElement('div');
    columns.className = 'footer-columns';
    columns.append(brand, shop, support, social);
    footer.prepend(columns);
  }

  block.append(footer);
}
