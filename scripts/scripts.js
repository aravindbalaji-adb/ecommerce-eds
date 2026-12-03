import {
  loadHeader,
  loadFooter,
  decorateIcons,
  decorateSections,
  decorateBlocks,
  decorateTemplateAndTheme,
  waitForFirstImage,
  loadSection,
  loadSections,
  loadCSS,
  buildBlock,
} from './aem.js';

import decorateSEO from './seo.js';
import decorateProductDetailContainer from '../blocks/product-detail-container/product-detail-container.js';

if (window.trustedTypes && window.trustedTypes.createPolicy) {
  const innerTT = window.trustedTypes.createPolicy('tt-inner', {
    createHTML: (s) => s, // avoid stack overflow
  });

  window.trustedTypes.createPolicy('default', {
    createHTML: (input, type, sink) => {
      let processedInput = input;
      if (/srcdoc\s*=/i.test(processedInput)) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('iframe[srcdoc]').forEach((el) => el.removeAttribute('srcdoc'));
        processedInput = doc.body.innerHTML;
      }
      if (sink.includes('createContextualFragment') || sink.includes('Document write')) {
        const doc = new DOMParser().parseFromString(innerTT.createHTML(processedInput), 'text/html');
        doc.querySelectorAll('script').forEach((el) => el.remove());
        processedInput = doc.body.innerHTML;
      }
      return processedInput;
    },
    createScriptURL: (input) => input,
    createScript: (input) => input,
  });
}

decorateSEO();

/**
 * load fonts.css and set a session storage flag
 */
async function loadFonts() {
  await loadCSS(`${window.hlx.codeBasePath}/styles/fonts.css`);
  try {
    if (!window.location.hostname.includes('localhost')) sessionStorage.setItem('fonts-loaded', 'true');
  } catch (e) {
    // do nothing
  }
}

/**
 * Turns `/widgets/...` links into widget blocks.
 * @param {Element} main The container element
 */
function buildWidgetAutoBlocks(main) {
  const widgetLinks = [...main.querySelectorAll('a[href*="/widgets/"]')];
  widgetLinks.forEach((link) => {
    if (link.closest('.widget')) return;
    const newLink = link.cloneNode(true);
    const widgetBlock = buildBlock('widget', { elems: [newLink] });
    const p = link.closest('p');
    if (
      p
      && p.querySelectorAll('a').length === 1
      && p.querySelector('a') === link
      && p.textContent.trim() === link.textContent.trim()
    ) {
      p.replaceWith(widgetBlock);
    } else {
      link.replaceWith(widgetBlock);
    }
  });
}

/**
 * Builds all synthetic blocks in a container element.
 * @param {Element} main The container element
 */
async function buildAutoBlocks(main) {
  try {
    // auto load `*/fragments/*` references
    const fragments = [...main.querySelectorAll('a[href*="/fragments/"]')].filter((f) => !f.closest('.fragment'));
    if (fragments.length > 0) {
      // eslint-disable-next-line import/no-cycle
      const { loadFragment } = await import('../blocks/fragment/fragment.js');
      await Promise.all(fragments.map(async (fragment) => {
        try {
          const { pathname } = new URL(fragment.href);
          const frag = await loadFragment(pathname);
          if (frag && fragment.parentElement) {
            fragment.parentElement.replaceWith(...frag.children);
          }
        } catch (error) {
          // eslint-disable-next-line no-console
          console.error('Fragment loading failed', error);
        }
      }));
    }
    buildWidgetAutoBlocks(main);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Auto Blocking failed', error);
  }
}

/**
 * Extracts icon, color, variant, and size tokens authored at the start of a button link.
 * @param {HTMLAnchorElement} link The authored link
 * @returns {{ classes: string[] }}
 */
function getButtonOptions(link) {
  const colorClasses = ['primary', 'secondary', 'success', 'accent'];
  const variantClasses = ['contained', 'outlined', 'text', 'tertiary'];
  const sizeClasses = ['sm', 'md', 'lg'];
  const modifierClasses = ['full-width', 'icon-only'];
  const textNode = [...link.childNodes].find(
    (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim(),
  );
  if (!textNode) return { classes: [] };

  const iconMatch = /^(\s*):([a-z0-9-]+):/i.exec(textNode.textContent);
  const hasIcon = !!iconMatch || !!link.querySelector('span.icon');
  if (iconMatch) {
    const icon = document.createElement('span');
    icon.classList.add('icon', `icon-${iconMatch[2].toLowerCase()}`);
    icon.setAttribute('aria-hidden', 'true');
    link.insertBefore(icon, textNode);
    textNode.textContent = textNode.textContent.slice(iconMatch[0].length);
    decorateIcons(link);
  }
  if (!hasIcon) return { classes: [] };

  const options = {};
  const modifiers = [];
  let text = textNode.textContent.trimStart();
  let tokenMatch = /^([a-z][a-z0-9-]*)\s+/i.exec(text);
  while (tokenMatch) {
    const token = tokenMatch[1].toLowerCase();
    if (colorClasses.includes(token)) options.color = token;
    else if (variantClasses.includes(token)) options.variant = token;
    else if (sizeClasses.includes(token)) options.size = token;
    else if (modifierClasses.includes(token)) modifiers.push(token);
    else break;

    text = text.slice(tokenMatch[0].length);
    tokenMatch = /^([a-z][a-z0-9-]*)\s+/i.exec(text);
  }
  textNode.textContent = text.trimStart();
  if (modifiers.includes('icon-only')) {
    const label = document.createElement('span');
    label.className = 'button-label';
    label.textContent = textNode.textContent.trim();
    textNode.replaceWith(label);
  }

  return {
    classes: [
      options.color,
      options.variant,
      options.size,
      ...modifiers,
    ].filter(Boolean),
  };
}

/**
 * Decorates formatted links to style them as buttons.
 * @param {HTMLElement} main The main container element
 */
export function decorateButtons(element) {
  element.querySelectorAll('a').forEach((a) => {
    a.title = a.title || a.textContent;
    if (a.href === a.textContent.trim() || a.querySelector('img')) {
      return;
    }

    const parent = a.parentElement;
    const isEmphasis = parent?.matches('strong, em');
    const wrapper = isEmphasis ? parent.parentElement : parent;
    const isFormattedButton = isEmphasis
      && [...parent.childNodes].every((node) => (
        node === a || (node.nodeType === Node.TEXT_NODE && !node.textContent.trim())
      ));
    const isStandaloneButton = parent
      && (parent.tagName === 'P' || parent.tagName === 'DIV')
      && [...parent.childNodes].every((node) => (
        node === a || (node.nodeType === Node.TEXT_NODE && !node.textContent.trim())
      ));

    if (!isFormattedButton && !isStandaloneButton) {
      return;
    }

    if (!wrapper || !['P', 'DIV'].includes(wrapper.tagName)) {
      return;
    }

    a.classList.remove('primary', 'secondary', 'success', 'accent');
    a.classList.add('button', isEmphasis && parent.tagName === 'EM' ? 'secondary' : 'primary');
    wrapper.classList.add('button-container');
  });
}

/**
 * Inlines button icons so SVG currentColor follows the button's color.
 * @param {HTMLElement} main The main container element
 */
async function inlineButtonIcons(main) {
  const icons = [...main.querySelectorAll('.button .icon img[data-icon-name]')];
  const svgCache = new Map();

  await Promise.all(icons.map(async (image) => {
    const { src } = image;
    if (!svgCache.has(src)) {
      svgCache.set(src, fetch(src)
        .then((response) => {
          if (!response.ok) throw new Error(`Icon request failed: ${response.status}`);
          return response.text();
        })
        .then((markup) => {
          const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
          const svg = parsed.documentElement;
          if (svg.localName !== 'svg' || parsed.querySelector('parsererror')) {
            throw new Error('Icon response is not a valid SVG');
          }

          [svg, ...svg.querySelectorAll('*')].forEach((element) => {
            if (['script', 'foreignObject'].includes(element.localName)) {
              element.remove();
              return;
            }
            [...element.attributes].forEach((attribute) => {
              if (/^on/i.test(attribute.name) || attribute.name === 'href') {
                element.removeAttribute(attribute.name);
              }
            });
          });
          return svg;
        }));
    }

    try {
      const svg = await svgCache.get(src);
      if (image.isConnected) image.replaceWith(document.importNode(svg, true));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(`Failed to inline button icon "${image.dataset.iconName}"`, error);
    }
  }));
}

/**
 * Adds a product list block to an empty category route.
 * The block reads the category from the URL and filters the product list.
 * @param {Element} main The main element
 */

function buildCategoryListing(main) {
  const slugMatch = window.location.pathname.match(/^\/(?:pages\/)?category\/([^/]+)\/?$/);
  if (!slugMatch || main.textContent.trim() || main.querySelector('.product-list')) {
    return;
  }

  const section = main.querySelector(':scope > div') || main.appendChild(document.createElement('div'));
  const block = document.createElement('div');
  block.className = 'product-list';
  const row = document.createElement('div');
  const cell = document.createElement('div');
  cell.textContent = slugMatch[1];
  row.append(cell);
  block.append(row);
  section.append(block);
}

/**
 * Builds commerce blocks for empty cart and checkout routes.
 * @param {Element} main The main element
 */
function buildCommercePage(main) {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const blockNames = {
    '/cart': ['cart', 'cart-summary'],
    '/checkout': ['checkout'],
    '/account': ['account'],
  }[pathname];

  if (
    !blockNames
    || main.textContent.trim()
    || main.querySelector('.block, .cart, .cart-summary, .checkout, .account, img, picture, a, table, form')
  ) {
    return;
  }

  main.replaceChildren();
  blockNames.forEach((name) => {
    const section = document.createElement('div');
    const block = document.createElement('div');

    block.className = name;
    section.append(block);
    main.append(section);
  });
}

/**
 * Decorates the main element.
 * @param {Element} main The main element
 * @param {{ isFragment?: boolean }} options Decoration options
 */
// eslint-disable-next-line import/prefer-default-export
export async function decorateMain(main, { isFragment = false } = {}) {
  decorateIcons(main);
  await buildAutoBlocks(main);
  if (!isFragment) {
    buildCategoryListing(main);
    buildCommercePage(main);
  }
  decorateSections(main);
  decorateBlocks(main);
  decorateButtons(main);
  inlineButtonIcons(main);
}

/**
 * Loads everything needed to get to LCP.
 * @param {Element} doc The container element
 */
async function loadEager(doc) {
  document.documentElement.lang = 'en';
  decorateTemplateAndTheme();
  const main = doc.querySelector('main');
  if (main) {
    await decorateMain(main);
    if (main.querySelector('.product-detail-container')) {
      await loadCSS(`${window.hlx.codeBasePath}/blocks/product-detail-container/product-detail-container.css`);
    }
    document.body.classList.add('appear');
    const firstSection = main.querySelector('.section');
    await loadSection(firstSection, waitForFirstImage);
    if (firstSection?.classList.contains('product-detail-container')) {
      decorateProductDetailContainer(firstSection);
    }
  }

  try {
    /* if desktop (proxy for fast connection) or fonts already loaded, load fonts.css */
    if (window.innerWidth >= 900 || sessionStorage.getItem('fonts-loaded')) {
      loadFonts();
    }
  } catch (e) {
    // do nothing
  }
}

/**
 * Loads everything that doesn't need to be delayed.
 * @param {Element} doc The container element
 */
async function loadLazy(doc) {
  loadHeader(doc.querySelector('body > header'));

  const main = doc.querySelector('main');
  await loadSections(main);
  main?.querySelectorAll('.product-detail-container').forEach(decorateProductDetailContainer);

  const { hash } = window.location;
  const element = hash ? doc.getElementById(hash.substring(1)) : false;
  if (hash && element) element.scrollIntoView();

  loadFooter(doc.querySelector('body > footer'));

  loadCSS(`${window.hlx.codeBasePath}/styles/lazy-styles.css`);
  loadFonts();
}

/**
 * Loads everything that happens a lot later,
 * without impacting the user experience.
 */
function loadDelayed() {
  import('./consent-check.js');
  // load anything that can be postponed to the latest here
}

async function loadPage() {
  if (window.location.pathname === '/') {
    window.location.replace('/pages/');
    return;
  }

  await loadEager(document);
  await loadLazy(document);
  loadDelayed();
}

loadPage();
