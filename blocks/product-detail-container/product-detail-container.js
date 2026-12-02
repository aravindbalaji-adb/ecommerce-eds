import { addToCart, buyNow } from '../../scripts/cart-state.js';
import { toAmount } from '../../scripts/product-utils.js';
import { createProductDetailBreadcrumb } from '../../scripts/breadcrumb-trails.js';
import { HEART_FILLED_ICON, HEART_ICON } from '../../scripts/svg.js';
import { isFavorite, setFavorite } from '../../scripts/user-store.js';
import showToast from '../../scripts/toast.js';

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

function createLightbox(mediaItems, selectImage) {
  const dialog = document.createElement('dialog');
  dialog.className = 'product-detail-gallery-lightbox';
  dialog.setAttribute('aria-label', 'Product image gallery');

  const content = document.createElement('div');
  content.className = 'product-detail-gallery-lightbox-content';

  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'product-detail-gallery-lightbox-close';
  closeButton.textContent = '×';
  closeButton.setAttribute('aria-label', 'Close image gallery');

  const stage = document.createElement('div');
  stage.className = 'product-detail-gallery-lightbox-stage';
  stage.setAttribute('aria-live', 'polite');

  const thumbnails = document.createElement('div');
  thumbnails.className = 'product-detail-gallery-lightbox-thumbnails';
  thumbnails.setAttribute('role', 'group');
  thumbnails.setAttribute('aria-label', 'All product images');
  let thumbnailButtons = [];
  let returnFocus;

  function showImage(index) {
    const media = mediaItems[index];
    stage.replaceChildren(media.cloneNode(true));
    stage.querySelector('img')?.setAttribute('loading', 'eager');
    thumbnailButtons.forEach((button, buttonIndex) => {
      button.setAttribute('aria-pressed', String(buttonIndex === index));
    });
  }

  thumbnailButtons = mediaItems.map((media, index) => {
    const image = imageFor(media);
    const label = image.alt.trim() || `Product image ${index + 1}`;
    const button = document.createElement('button');
    const thumbnail = media.cloneNode(true);
    const thumbnailImage = imageFor(thumbnail);

    button.type = 'button';
    button.className = 'product-detail-gallery-lightbox-thumbnail';
    button.setAttribute('aria-label', `View ${label}`);
    button.setAttribute('aria-pressed', 'false');
    thumbnailImage.alt = '';
    thumbnailImage.loading = 'lazy';
    button.append(thumbnail);
    button.addEventListener('click', () => {
      showImage(index);
      selectImage(index);
    });
    thumbnails.append(button);
    return button;
  });

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    returnFocus?.focus();
  });
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const activeIndex = thumbnailButtons.findIndex(
      (button) => button.getAttribute('aria-pressed') === 'true',
    );
    const nextIndex = (activeIndex + (event.key === 'ArrowRight' ? 1 : -1) + mediaItems.length)
      % mediaItems.length;
    showImage(nextIndex);
    selectImage(nextIndex);
  });

  content.append(closeButton, stage, thumbnails);
  dialog.append(content);

  return {
    dialog,
    open(index, trigger) {
      returnFocus = trigger;
      showImage(index);
      dialog.showModal();
      closeButton.focus();
    },
  };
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
  let selectedIndex = 0;
  const selectImage = (index) => {
    selectedIndex = index;
    stage.replaceChildren(mediaItems[index].cloneNode(true));
    stage.querySelector('img')?.setAttribute('loading', 'eager');
    thumbnails.querySelectorAll('.product-detail-gallery-thumbnail').forEach((button, buttonIndex) => {
      button.setAttribute('aria-pressed', String(buttonIndex === index));
    });
  };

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
    button.addEventListener('click', () => selectImage(index));

    thumbnails.append(button);
  });

  console.log("mediaItems.length: ", mediaItems.length);
  if (mediaItems.length > maxVisibleThumbnails) {
    const moreButton = document.createElement('button');
    const hiddenThumbnails = [...thumbnails.querySelectorAll('button[hidden]')];
    const lightbox = createLightbox(mediaItems, selectImage);

    moreButton.type = 'button';
    moreButton.className = 'product-detail-gallery-more';
    moreButton.textContent = `+${hiddenThumbnails.length}`;
    moreButton.setAttribute('aria-haspopup', 'dialog');
    moreButton.setAttribute('aria-label', `View all ${mediaItems.length} product images`);
    moreButton.addEventListener('click', () => lightbox.open(selectedIndex, moreButton));
    thumbnails.append(moreButton);
    gallery.append(lightbox.dialog);
  }

  selectImage(0);
  viewer.append(stage, thumbnails);
  const lightbox = gallery.querySelector('.product-detail-gallery-lightbox');
  gallery.replaceChildren(viewer, ...(lightbox ? [lightbox] : []));
}

function getProduct(section, detailBlock, infoCell, mediaCell) {
  const heading = infoCell.querySelector('h1, h2, h3, h4');
  const priceText = [...infoCell.querySelectorAll('p')]
    .map((paragraph) => paragraph.textContent)
    .find((text) => /(?:₹|Rs\.?\s*)[\d,]+(?:\.\d{1,2})?/i.test(text)) || '';
  const prices = [...priceText.matchAll(/(?:₹|Rs\.?\s*)([\d,]+(?:\.\d{1,2})?)/gi)]
    .map((match) => toAmount(match[1]));
  const image = mediaCell.querySelector('.product-detail-gallery-stage img, picture img, img');
  const pageSlug = window.location.pathname.split('/').filter(Boolean).pop() || 'product';
  const productId = section.dataset.productId
    || detailBlock.dataset.productId
    || document.querySelector('meta[name="product-id"]')?.content
    || pageSlug;
  const productText = infoCell.textContent.toLowerCase();
  let stock = '';
  if (/out of stock|sold out/.test(productText)) {
    stock = 'Out of stock';
  } else if (/in stock/.test(productText)) {
    stock = 'In stock';
  }

  return {
    id: productId,
    name: heading?.textContent.trim() || document.title,
    image: image?.currentSrc || image?.src || '',
    price: prices[0] || 0,
    mrp: prices[1] || prices[0] || 0,
    stock,
    attributes: [],
  };
}

function decoratePurchaseActions(infoCell, product) {
  infoCell.querySelectorAll('a[href]').forEach((link) => {
    const label = `${link.textContent} ${link.getAttribute('title') || ''}`.toLowerCase();
    const href = new URL(link.href, window.location.href).pathname;
    const buyButton = /buy now|checkout/.test(label) || href.endsWith('/checkout');
    const addButton = /add to cart/.test(label) || href.endsWith('/cart');

    if (!buyButton && !addButton) return;

    link.addEventListener('click', (event) => {
      event.preventDefault();
      if (!product.name || !product.price) {
        showToast('Product details or price are missing. Please try again later.', { type: 'error' });
        return;
      }
      if (product.stock === 'Out of stock') {
        showToast('This product is currently out of stock.', { type: 'error' });
        return;
      }

      if (buyButton) {
        buyNow(product);
        window.location.assign(link.href);
      } else {
        addToCart(product);
        showToast(`${product.name} added to your cart.`);
      }
    });
  });
}

function getProductCategory(section) {
  const authoredCategory = section.dataset.category?.trim();
  if (authoredCategory) return authoredCategory;

  const segments = window.location.pathname.split('/').filter(Boolean);
  return segments[0] === 'products' && segments.length > 2 ? segments[1] : '';
}

function createWishlistButton(product, section) {
  const button = document.createElement('button');
  const icon = document.createElement('img');
  const title = product.name || 'product';
  const slug = window.location.pathname.split('/').filter(Boolean).pop() || product.id;
  let isActive = isFavorite(product.id);

  button.type = 'button';
  button.className = 'product-detail-wishlist';
  button.setAttribute('aria-pressed', String(isActive));
  icon.alt = '';
  icon.setAttribute('aria-hidden', 'true');
  button.append(icon);

  const update = () => {
    button.setAttribute('aria-pressed', String(isActive));
    button.setAttribute(
      'aria-label',
      isActive ? `Remove ${title} from wishlist` : `Add ${title} to wishlist`,
    );
    icon.src = isActive ? HEART_FILLED_ICON : HEART_ICON;
  };

  button.addEventListener('click', () => {
    isActive = !isActive;
    update();
    setFavorite({
      ...product,
      title,
      slug,
      category: getProductCategory(section),
    }, isActive);
  });
  update();

  return button;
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

  const product = getProduct(section, detailBlock, infoCell, mediaCell);
  decoratePurchaseActions(infoCell, product);
  mediaCell.append(createWishlistButton(product, section));
  if (!section.querySelector('.breadcrumbs')) {
    section.prepend(createProductDetailBreadcrumb(
      { title: product.name },
      getProductCategory(section),
    ));
  }

  const tableWrapper = section.querySelector('.table-wrapper');
  tableWrapper?.classList.add('product-detail-specifications');
  section.dataset.productDetailDecorated = 'true';
}
