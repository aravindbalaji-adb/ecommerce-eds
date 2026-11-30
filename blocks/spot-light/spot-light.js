const EAGER_TILE_COUNT = 4;

/**
 * Turns each authored cell (a link wrapping a picture) into a tile.
 * Images are authored at 3:4, so the tile ratio matches them.
 */
export default function decorate(block) {
  const tiles = [...block.querySelectorAll(':scope > div > div')]
    .map((cell) => {
      const link = cell.querySelector('a');
      const picture = cell.querySelector('picture');
      return link && picture ? { href: link.getAttribute('href'), picture } : null;
    })
    .filter(Boolean);

  const heading = document.createElement('h2');
  heading.className = 'spot-light-heading';
  heading.textContent = 'Shop by Category';

  const grid = document.createElement('div');
  grid.className = 'spot-light-grid';

  tiles.forEach(({ href, picture }, index) => {
    const item = document.createElement('a');
    item.className = 'spot-light-item';
    item.href = href;

    const image = picture.querySelector('img');
    if (image) {
      image.className = 'spot-light-image';
      image.loading = index < EAGER_TILE_COUNT ? 'eager' : 'lazy';
      image.decoding = 'async';
    }

    item.append(picture);
    grid.append(item);
  });

  block.replaceChildren(heading, grid);
}
