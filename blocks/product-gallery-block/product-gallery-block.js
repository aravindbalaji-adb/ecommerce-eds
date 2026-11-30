import createGallery from './gallery.js';
import { getCellSource } from '../../scripts/product-table.js';
import { subscribeVariant } from '../../scripts/product-state.js';
import { getPageMeta, getProductName } from '../../scripts/seo.js';

function getAuthoredSources(block) {
  return [...block.querySelectorAll(':scope > div > div')]
    .map((cell) => getCellSource(cell))
    .filter(Boolean);
}

function dedupe(sources) {
  return [...new Set(sources)];
}

/**
 * Product Gallery block. Authored images are listed as rows, one image per cell.
 * A selected colour variant's image is shown first.
 *
 * @param {HTMLElement} block Block
 */
export default function decorate(block) {
  const authored = getAuthoredSources(block);
  const fallback = getPageMeta('image');
  const label = getProductName(document.title);
  const baseSources = dedupe(authored.length ? authored : [fallback]).filter(Boolean);
  let gallery = null;
  let lastKey = null;

  block.classList.add('product-gallery-block');

  subscribeVariant((variant) => {
    const sources = dedupe([variant?.image, ...baseSources].filter(Boolean));
    const key = sources.join('|');

    if (key === lastKey) {
      return;
    }

    lastKey = key;

    if (gallery) {
      gallery.setSources(sources);
    } else {
      gallery = createGallery(sources, label);
      block.replaceChildren(gallery.element);
    }
  });
}

