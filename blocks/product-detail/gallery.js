import { createButton } from '../button/button.js';
import {
  CHEVRON_LEFT_ICON,
  CHEVRON_RIGHT_ICON,
  PRODUCT_FALLBACK_IMAGE,
} from '../../scripts/svg.js';

const SWIPE_DISTANCE = 40;

function createFallback(label) {
  const fallback = document.createElement('span');

  fallback.className = 'product-detail-fallback';
  fallback.setAttribute('role', 'img');
  fallback.setAttribute('aria-label', label);
  fallback.style.setProperty(
    '--product-fallback-icon',
    `url("${PRODUCT_FALLBACK_IMAGE}")`,
  );

  return fallback;
}

function createImage(src, label, { eager = false } = {}) {
  if (!src) {
    return createFallback(label);
  }

  const image = document.createElement('img');

  image.src = src;
  image.alt = label;
  image.decoding = 'async';
  image.loading = eager ? 'eager' : 'lazy';

  image.addEventListener('error', () => {
    image.replaceWith(createFallback(label));
  }, { once: true });

  return image;
}

function createArrow(direction, icon, title) {
  const { wrapper, button } = createButton({
    href: '#',
    title,
    iconSrc: icon,
    iconName: direction,
    iconOnly: true,
    color: 'secondary',
    variant: 'outlined',
    size: 'sm',
  });

  wrapper.classList.add('product-detail-arrow', `product-detail-${direction}`);

  return { wrapper, button };
}

/**
 * Creates an interactive product gallery.
 *
 * @param {string[]} sources Image URLs (empty list shows the fallback)
 * @param {string} label Accessible label for images
 * @param {HTMLElement} [overlay] Element pinned to the stage's top right (e.g. wishlist)
 * @returns {HTMLElement}
 */
export default function createGallery(sources, label, overlay) {
  const images = sources.length ? sources : [''];
  const multiple = images.length > 1;
  let index = 0;

  const gallery = document.createElement('div');
  const thumbs = document.createElement('ul');
  const stage = document.createElement('div');
  const counter = document.createElement('p');

  gallery.className = 'product-detail-gallery';
  thumbs.className = 'product-detail-thumbs';
  stage.className = 'product-detail-stage';
  counter.className = 'product-detail-counter';
  counter.setAttribute('aria-live', 'polite');

  const thumbButtons = images.map((src, position) => {
    const item = document.createElement('li');
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'product-detail-thumb';
    button.setAttribute('aria-label', `Show image ${position + 1} of ${images.length}`);
    button.append(createImage(src, ''));
    button.addEventListener('click', () => select(position));

    item.append(button);
    thumbs.append(item);

    return button;
  });

  const previous = createArrow('previous', CHEVRON_LEFT_ICON, 'Previous image');
  const next = createArrow('next', CHEVRON_RIGHT_ICON, 'Next image');

  let media = null;

  // Controls are added once so they keep hover/focus state when the image changes.
  stage.append(
    ...(overlay ? [overlay] : []),
    ...(multiple ? [previous.wrapper, next.wrapper, counter] : []),
  );

  // Warm the cache so switching images doesn't flash an empty stage.
  images.forEach((src) => {
    if (src) {
      new Image().src = src;
    }
  });

  function select(target, { focus = false } = {}) {
    index = (target + images.length) % images.length;

    const nextMedia = createImage(images[index], label, { eager: true });

    if (media) {
      media.replaceWith(nextMedia);
    } else {
      stage.prepend(nextMedia);
    }

    media = nextMedia;

    counter.textContent = `${index + 1} / ${images.length}`;

    thumbButtons.forEach((button, position) => {
      if (position === index) {
        button.setAttribute('aria-current', 'true');
        button.scrollIntoView({ block: 'nearest', inline: 'nearest' });

        if (focus) {
          button.focus();
        }
      } else {
        button.removeAttribute('aria-current');
      }
    });
  }

  [[previous, -1], [next, 1]].forEach(([{ button }, step]) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      select(index + step);
    });
  });

  thumbs.addEventListener('keydown', (event) => {
    const steps = {
      ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1,
    };

    if (steps[event.key]) {
      event.preventDefault();
      select(index + steps[event.key], { focus: true });
    }
  });

  stage.addEventListener('pointermove', (event) => {
    const box = stage.getBoundingClientRect();

    stage.style.setProperty('--zoom-x', `${((event.clientX - box.left) / box.width) * 100}%`);
    stage.style.setProperty('--zoom-y', `${((event.clientY - box.top) / box.height) * 100}%`);
  });

  let startX = null;

  stage.addEventListener('pointerdown', (event) => {
    startX = event.clientX;
  });

  stage.addEventListener('pointerup', (event) => {
    if (startX !== null && multiple && event.pointerType !== 'mouse') {
      const delta = event.clientX - startX;

      if (Math.abs(delta) > SWIPE_DISTANCE) {
        select(index + (delta < 0 ? 1 : -1));
      }
    }

    startX = null;
  });

  select(0);

  gallery.append(stage);

  if (multiple) {
    gallery.prepend(thumbs);
  }

  return gallery;
}
