import { getMetadata } from '../../scripts/aem.js';
import { getUser } from '../../scripts/user-store.js';
import { loadFragment } from '../fragment/fragment.js';

// media query match that indicates mobile/tablet width
const isDesktop = window.matchMedia('(min-width: 1024px)');

function updateLinkCount(link, count) {
  if (!link) return;

  const label = link.title || link.textContent.trim();
  const itemLabel = count === 1 ? 'item' : 'items';

  link.dataset.count = count > 99 ? '99+' : String(count);
  link.setAttribute(
    'aria-label',
    count ? `${label}, ${count} ${itemLabel}` : label,
  );
}

function updateHeaderCounts(nav) {
  const user = getUser();
  const favoriteLink = nav.querySelector(
    '.nav-tools a[title="Favorite"], .nav-tools a[title="Favourite"], '
      + '.nav-tools a[href*="type=favorite"], .nav-tools a[href*="type=favourite"]',
  );
  const cartLink = nav.querySelector('.nav-tools a[title="Cart"], .nav-tools a[href$="/cart"]');
  const cartCount = user.cart.reduce((total, item) => {
    const quantity = Number(item.quantity);
    return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 1);
  }, 0);

  updateLinkCount(favoriteLink, user.favorites.length);
  updateLinkCount(cartLink, cartCount);
}

function getToolIcon(section) {
  return [...section.querySelectorAll('.icon')].find((icon) => (
    !icon.closest('.columns, .columns-wrapper, .search-wrapper, .search.block, .search-dropdown')
  ));
}

function closeOnEscape(e) {
  if (e.code === 'Escape') {
    const nav = document.getElementById('nav');
    const navigationList = nav.querySelector('.navigation-list');
    if (!navigationList) return;
    const navSectionExpanded = navigationList.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(nav);
      navSectionExpanded.focus();
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, false);
      nav.querySelector('button').focus();
    }
  }
}

function closeOnFocusLost(e) {
  const nav = e.currentTarget;
  if (!nav.contains(e.relatedTarget)) {
    const navigationList = nav.querySelector('.navigation-list');
    if (!navigationList) return;
    const navSectionExpanded = navigationList.querySelector('[aria-expanded="true"]');
    if (navSectionExpanded && isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleAllNavSections(nav, false);
    } else if (!isDesktop.matches) {
      // eslint-disable-next-line no-use-before-define
      toggleMenu(nav, false);
    }
  }
}

function openOnKeydown(e) {
  const focused = document.activeElement;
  const isNavDrop = focused.className === 'nav-drop';
  if (isNavDrop && (e.code === 'Enter' || e.code === 'Space')) {
    const dropExpanded = focused.getAttribute('aria-expanded') === 'true';
    // eslint-disable-next-line no-use-before-define
    toggleAllNavSections(focused.closest('nav'));
    focused.setAttribute('aria-expanded', dropExpanded ? 'false' : 'true');
  }
}

function focusNavSection() {
  document.activeElement.addEventListener('keydown', openOnKeydown);
}

/**
 * Toggles all nav sections
 * @param {Element} sections The container element
 * @param {Boolean} expanded Whether the element should be expanded or collapsed
 */
function toggleAllNavSections(nav, expanded = false) {
  if (!nav) return;
  nav.querySelectorAll('.navigation-list > .nav-drop').forEach((section) => {
    section.setAttribute('aria-expanded', expanded);
  });
}

/**
 * Toggles the entire nav
 * @param {Element} nav The container element
 * @param {*} forceExpanded Optional param to force nav expand behavior when not null
 */
function toggleMenu(nav, forceExpanded = null) {
  const expanded = forceExpanded !== null
    ? forceExpanded
    : nav.getAttribute('aria-expanded') !== 'true';
  const button = nav.querySelector('.nav-hamburger button');
  document.body.style.overflowY = expanded && !isDesktop.matches ? 'hidden' : '';
  nav.setAttribute('aria-expanded', expanded ? 'true' : 'false');
  toggleAllNavSections(nav);
  button.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  // enable nav dropdown keyboard accessibility
  const navDrops = nav.querySelectorAll('.nav-drop');
  if (isDesktop.matches) {
    navDrops.forEach((drop) => {
      if (!drop.hasAttribute('tabindex')) {
        drop.setAttribute('tabindex', 0);
        drop.addEventListener('focus', focusNavSection);
      }
    });
  } else {
    navDrops.forEach((drop) => {
      drop.removeAttribute('tabindex');
      drop.removeEventListener('focus', focusNavSection);
    });
  }

  // enable menu collapse on escape keypress
  if (!isDesktop.matches) {
    // collapse menu on escape press
    window.addEventListener('keydown', closeOnEscape);
    // collapse menu on focus lost
    nav.addEventListener('focusout', closeOnFocusLost);
  } else {
    window.removeEventListener('keydown', closeOnEscape);
    nav.removeEventListener('focusout', closeOnFocusLost);
  }
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  // load nav as fragment
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/fragments/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) throw new Error(`Unable to load header fragment: ${navPath}`);

  // decorate nav DOM
  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  const sections = [...nav.children];
  const brandSection = sections.find((section) => section.querySelector('picture img'));
  const brandMarker = brandSection && brandSection.querySelector('picture img');
  const searchSection = sections.find((section) => (
    section.querySelector('.search-wrapper, .search.block, .search-dropdown')
  ));
  const navigationSection = sections.find((section) => section.querySelector('.columns-wrapper'));
  const toolsSection = sections.find((section) => (
    section !== brandSection && getToolIcon(section)
  ));

  if (brandSection) brandSection.classList.add('nav-brand');
  if (toolsSection) toolsSection.classList.add('nav-tools');

  const brandLink = brandSection && brandSection.querySelector('.button');
  if (brandLink) {
    brandLink.className = '';
    const buttonContainer = brandLink.closest('.button-container');
    if (buttonContainer) buttonContainer.className = '';
  }

  const searchContent = searchSection
    && searchSection.querySelector('.search-wrapper, .search.block, .search-dropdown');
  let searchContainer;
  if (searchContent) {
    searchContainer = document.createElement('div');
    searchContainer.className = 'search-container';
    searchContainer.append(searchContent);
  }

  const columnsWrapper = navigationSection
    && navigationSection.querySelector('.columns-wrapper');
  const links = columnsWrapper ? columnsWrapper.querySelectorAll('a[href]') : [];
  const toolIcon = toolsSection && getToolIcon(toolsSection);
  let navigationList;
  if (links.length) {
    navigationList = document.createElement('ul');
    navigationList.className = 'navigation-list';
    links.forEach((link) => {
      const item = document.createElement('li');
      item.className = 'navigation-item';
      item.append(link);
      navigationList.append(item);
    });
  }

  const knownSections = new Set([
    brandSection,
    searchSection,
    navigationSection,
    toolsSection,
  ].filter(Boolean));
  const orderedContent = [];
  sections.forEach((section) => {
    const items = [];
    if (section === brandSection) items.push({ source: brandMarker, element: brandSection });
    if (section === searchSection && searchContainer) {
      items.push({ source: searchContent, element: searchContainer });
    }
    if (section === navigationSection && navigationList) {
      items.push({ source: columnsWrapper, element: navigationList });
    }
    if (section === toolsSection) items.push({ source: toolIcon, element: toolsSection });
    if (!knownSections.has(section)) items.push({ source: section, element: section });

    items.sort((first, second) => {
      if (first.source === second.source) return 0;
      const position = first.source.compareDocumentPosition(second.source);
      if (position & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
      if (position & Node.DOCUMENT_POSITION_PRECEDING) return 1;
      return 0;
    });
    orderedContent.push(...items.map((item) => item.element));
  });

  if (navigationList) columnsWrapper.remove();
  [searchSection, navigationSection].forEach((section) => {
    if (section && section !== brandSection && section !== toolsSection) section.remove();
  });
  nav.replaceChildren(...new Set(orderedContent.filter(Boolean)));

  // hamburger for mobile
  const hamburger = document.createElement('div');
  hamburger.classList.add('nav-hamburger');
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-label="Open navigation">
      <span class="nav-hamburger-icon"></span>
    </button>`;
  hamburger.addEventListener('click', () => toggleMenu(nav));
  nav.prepend(hamburger);
  nav.setAttribute('aria-expanded', 'false');
  // prevent mobile nav behavior on window resize
  toggleMenu(nav, false);
  isDesktop.addEventListener('change', () => toggleMenu(nav, false));

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);

  const updateCounts = () => updateHeaderCounts(nav);
  updateCounts();
  document.addEventListener('user:change', updateCounts);
  window.addEventListener('storage', (event) => {
    if (event.key === 'user') updateCounts();
  });
}
