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

function createThumbImage(src, label) {
  if (!src) {
    return createFallback(label);
  }

  const image = document.createElement('img');

  image.src = src;
  image.alt = label;
  image.decoding = 'async';
  image.loading = 'lazy';
  image.addEventListener('error', () => {
    image.replaceWith(createFallback(label));
  }, { once: true });

  return image;
}

function createArrow(direction, icon, title) {
  const wrapper = document.createElement('p');
  const button = document.createElement('button');
  const iconWrapper = document.createElement('span');
  const image = document.createElement('img');

  wrapper.className = `button-wrapper product-detail-arrow product-detail-${direction}`;
  button.type = 'button';
  button.className = `button secondary outlined sm icon-only product-detail-${direction}`;
  button.title = title;
  button.setAttribute('aria-label', title);
  iconWrapper.className = `icon icon-${direction}`;
  iconWrapper.setAttribute('aria-hidden', 'true');
  image.src = icon;
  image.alt = '';
  image.dataset.iconName = direction;
  image.width = 16;
  image.height = 16;
  image.loading = 'lazy';
  iconWrapper.append(image);
  button.append(iconWrapper);
  wrapper.append(button);

  return { wrapper, button };
}

/**
 * Creates an interactive product gallery. The stage keeps one <img> element and only
 * changes its src, so switching images or colour variants does not remove and re-create
 * the picture (which is what caused the flicker).
 *
 * @param {string[]} initialSources Image URLs (an empty list shows the fallback)
 * @param {string} label Accessible label for images
 * @returns {{ element: HTMLElement, setSources: (sources: string[]) => void }}
 */
export default function createGallery(initialSources, label) {
  const gallery = document.createElement('div');
  const thumbs = document.createElement('ul');
  const stage = document.createElement('div');
  const counter = document.createElement('p');
  const stageImage = document.createElement('img');
  const previous = createArrow('previous', CHEVRON_LEFT_ICON, 'Previous image');
  const next = createArrow('next', CHEVRON_RIGHT_ICON, 'Next image');
  let media = stageImage;
  let images = [];
  let thumbButtons = [];
  let index = 0;

  gallery.className = 'product-detail-gallery';
  thumbs.className = 'product-detail-thumbs';
  stage.className = 'product-detail-stage';
  counter.className = 'product-detail-counter';
  counter.setAttribute('aria-live', 'polite');
  stageImage.decoding = 'async';
  stageImage.alt = label;
  stageImage.addEventListener('error', () => {
    if (media === stageImage) {
      showMedia(createFallback(label));
    }
  });

  stage.append(stageImage, previous.wrapper, next.wrapper, counter);
  gallery.append(thumbs, stage);

  function showMedia(node) {
    if (media !== node) {
      media.replaceWith(node);
      media = node;
    }
  }

  function select(target, { focus = false } = {}) {
    index = (target + images.length) % images.length;

    const src = images[index];

    if (src) {
      if (stageImage.getAttribute('src') !== src) {
        stageImage.src = src;
      }
      showMedia(stageImage);
    } else {
      showMedia(createFallback(label));
    }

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

  function setSources(sources) {
    images = sources.length ? sources : [''];

    const multiple = images.length > 1;

    thumbButtons = [];
    thumbs.replaceChildren(...images.map((src, position) => {
      const item = document.createElement('li');
      const button = document.createElement('button');

      button.type = 'button';
      button.className = 'product-detail-thumb';
      button.setAttribute('aria-label', `Show image ${position + 1} of ${images.length}`);
      button.append(createThumbImage(src, ''));
      button.addEventListener('click', () => select(position));
      item.append(button);
      thumbButtons.push(button);

      return item;
    }));

    gallery.classList.toggle('is-single', !multiple);
    thumbs.hidden = !multiple;
    previous.wrapper.hidden = !multiple;
    next.wrapper.hidden = !multiple;
    counter.hidden = !multiple;

    select(0);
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
    if (startX !== null && images.length > 1 && event.pointerType !== 'mouse') {
      const delta = event.clientX - startX;

      if (Math.abs(delta) > SWIPE_DISTANCE) {
        select(index + (delta < 0 ? 1 : -1));
      }
    }

    startX = null;
  });

  setSources(initialSources);

  return { element: gallery, setSources };
}
