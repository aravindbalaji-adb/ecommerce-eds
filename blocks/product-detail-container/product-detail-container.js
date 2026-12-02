function imageKey(image) {
  const src = image.currentSrc || image.src || image.getAttribute('src') || '';

  try {
    const url = new URL(src, document.baseURI);
    return `${url.origin}${url.pathname}`;
  } catch {
    return src;
  }
}

function imageFor(media) {
  return media.matches('img') ? media : media.querySelector('img');
}

function collectMedia(...containers) {
  const mediaItems = [];
  const seen = new Set();

  containers.forEach((container) => {
    container?.querySelectorAll('picture, img').forEach((media) => {
      if (media.matches('img') && media.closest('picture')) return;

      const image = imageFor(media);
      if (!image) return;

      const key = imageKey(image);
      if (seen.has(key)) return;

      seen.add(key);
      mediaItems.push(media);
    });
  });

  return mediaItems;
}

function removeImage(picture, container) {
  let element = picture;
  element.remove();

  while (element.parentElement && element.parentElement !== container) {
    const parent = element.parentElement;
    if (parent.children.length || parent.textContent.trim()) break;
    element = parent;
    element.remove();
  }
}

function createGallery(gallery, mediaItems) {
  const maxVisibleThumbnails = 5;
  const viewer = document.createElement('div');
  viewer.className = 'product-detail-gallery-viewer';

  const stage = document.createElement('div');
  stage.className = 'product-detail-gallery-stage';

  const thumbnails = document.createElement('div');
  thumbnails.className = 'product-detail-gallery-thumbnails';
  thumbnails.setAttribute('role', 'group');
  thumbnails.setAttribute('aria-label', 'Product images');
  gallery.dataset.imageCount = String(mediaItems.length);

  mediaItems.forEach((media, index) => {
    const image = imageFor(media);
    const label = image.alt.trim() || `Product image ${index + 1}`;
    const button = document.createElement('button');
    const thumbnail = media.cloneNode(true);
    const thumbnailImage = imageFor(thumbnail);

    button.type = 'button';
    button.className = 'product-detail-gallery-thumbnail';
    button.setAttribute('aria-label', `View ${label}`);
    button.setAttribute('aria-pressed', String(index === 0));
    button.hidden = index >= maxVisibleThumbnails;
    thumbnailImage.alt = '';
    thumbnailImage.loading = 'lazy';
    button.append(thumbnail);
    button.addEventListener('click', () => {
      stage.replaceChildren(media.cloneNode(true));
      stage.querySelector('img')?.setAttribute('loading', 'eager');
      thumbnails.querySelectorAll('button').forEach((thumbnailButton) => {
        thumbnailButton.setAttribute('aria-pressed', String(thumbnailButton === button));
      });
    });

    thumbnails.append(button);
  });

  if (mediaItems.length > maxVisibleThumbnails) {
    const moreButton = document.createElement('button');
    let expanded = false;
    const hiddenThumbnails = [...thumbnails.querySelectorAll('button[hidden]')];

    moreButton.type = 'button';
    moreButton.className = 'product-detail-gallery-more';
    moreButton.textContent = `+${hiddenThumbnails.length}`;
    moreButton.setAttribute('aria-expanded', 'false');
    moreButton.setAttribute('aria-label', `Show ${hiddenThumbnails.length} more product images`);
    moreButton.addEventListener('click', () => {
      expanded = !expanded;
      hiddenThumbnails.forEach((button) => {
        button.hidden = !expanded;
      });
      moreButton.textContent = expanded ? 'Show fewer' : `+${hiddenThumbnails.length}`;
      moreButton.setAttribute('aria-expanded', String(expanded));
      moreButton.setAttribute(
        'aria-label',
        expanded ? 'Show fewer product images' : `Show ${hiddenThumbnails.length} more product images`,
      );
    });
    thumbnails.append(moreButton);
  }

  stage.append(mediaItems[0].cloneNode(true));
  stage.querySelector('img')?.setAttribute('loading', 'eager');
  viewer.append(stage, thumbnails);
  gallery.replaceChildren(viewer);
}

/**
 * Enhances an authored product section containing a Columns detail block and an
 * optional Columns block with the `image-gallery` style.
 * @param {HTMLElement} section Product detail section
 */
export default function decorate(section) {
  if (section.dataset.productDetailDecorated === 'true') return;

  const columns = [...section.querySelectorAll('.columns')]
    .filter((block) => !block.classList.contains('image-gallery'));
  const detailBlock = columns.find((block) => block.closest('.section') === section);
  const row = detailBlock?.firstElementChild;
  const cells = row ? [...row.children] : [];
  const gallery = section.querySelector('.columns.image-gallery');
  const titleCell = cells.find((cell) => cell.querySelector('h1, h2, h3, h4'));
  const imageCell = cells.find((cell) => cell.querySelector('picture img, img'));
  const mediaCell = imageCell || (gallery
    ? (titleCell ? cells.find((cell) => cell !== titleCell) : cells[0])
    : null);
  const infoCells = cells.filter((cell) => cell !== mediaCell);
  let infoCell = (titleCell && titleCell !== mediaCell) ? titleCell : infoCells[0];

  if (!detailBlock || !mediaCell || !infoCell) return;

  if (infoCells.length > 1) {
    infoCell = document.createElement('div');
    infoCell.className = 'product-detail-copy';
    infoCell.append(...infoCells);
    row.append(infoCell);
  }

  detailBlock.classList.add('product-detail-layout');
  detailBlock.parentElement?.classList.add('product-detail-main-wrapper');
  mediaCell.classList.add('product-detail-media');
  infoCell.classList.add('product-detail-copy');

  const galleryWrapper = gallery?.parentElement;
  const mediaItems = collectMedia(mediaCell, gallery);

  if (gallery && galleryWrapper && mediaItems.length) {
    const primaryMedia = collectMedia(mediaCell);
    gallery.classList.add('product-detail-gallery');
    galleryWrapper.classList.add('product-detail-gallery-wrapper');
    createGallery(gallery, mediaItems);
    primaryMedia.forEach((media) => removeImage(media, mediaCell));
    mediaCell.append(galleryWrapper);
  }

  const tableWrapper = section.querySelector('.table-wrapper');
  tableWrapper?.classList.add('product-detail-specifications');
  section.dataset.productDetailDecorated = 'true';
}
