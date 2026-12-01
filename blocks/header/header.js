// import { loadFragment } from '../fragment/fragment.js';
// import { getUser } from '../../scripts/user-store.js';
// import { SVG_PATHS } from '../../scripts/svg.js';

// const TOOL_LINKS = [
//   {
//     key: 'favourite',
//     href: '/account?type=favourite',
//     label: 'Favourites',
//     icon: 'heart',
//   },
//   {
//     key: 'account',
//     href: '/account?type=overview',
//     label: 'Account',
//     icon: 'user',
//   },
//   {
//     key: 'cart',
//     href: '/cart',
//     label: 'Cart',
//     icon: 'cart',
//   },
// ];

// const desktopMedia = window.matchMedia('(min-width: 1200px)');

// const OPEN_ICON = '/icons/expand.svg';
// const CLOSE_ICON = '/icons/collapse.svg';

// /**
//  * Updates navigation open/close state.
//  *
//  * @param {HTMLElement} nav
//  * @param {HTMLButtonElement} button
//  * @param {boolean} expanded
//  */
// function setNavigationState(nav, button, expanded) {
//   nav.setAttribute('aria-expanded', String(expanded));
//   button.setAttribute('aria-expanded', String(expanded));

//   const label = expanded
//     ? 'Close navigation'
//     : 'Open navigation';

//   button.setAttribute('aria-label', label);

//   const buttonLabel = button.querySelector('.button-label');

//   if (buttonLabel) {
//     buttonLabel.textContent = label;
//   }

//   const icon = button.querySelector('.icon');
//   const iconImage = icon?.querySelector('img');

//   if (!icon || !iconImage) {
//     return;
//   }

//   if (expanded) {
//     icon.classList.remove('icon-search');
//     icon.classList.add('icon-close');

//     iconImage.src = CLOSE_ICON;
//     iconImage.dataset.iconName = 'close';
//   } else {
//     icon.classList.remove('icon-close');
//     icon.classList.add('icon-search');

//     iconImage.src = OPEN_ICON;
//     iconImage.dataset.iconName = 'search';
//   }
// }

// /**
//  * Desktop navigation is always expanded.
//  * Mobile/tablet navigation starts collapsed.
//  *
//  * @param {HTMLElement} nav
//  * @param {HTMLButtonElement} button
//  */
// function updateResponsiveState(nav, button) {
//   setNavigationState(
//     nav,
//     button,
//     desktopMedia.matches,
//   );
// }

// /**
//  * Creates the responsive navigation button.
//  *
//  * @returns {{ container: HTMLElement, button: HTMLButtonElement }}
//  */
// function createNavigationButton() {
//   const container = document.createElement('div');
//   container.className = 'nav-hamburger';

//   const button = document.createElement('button');

//   button.type = 'button';

//   /* Existing design-system button classes */
//   button.className = 'button secondary text md icon-only';

//   button.setAttribute('aria-controls', 'nav');
//   button.setAttribute('aria-expanded', 'false');
//   button.setAttribute('aria-label', 'Open navigation');

//   /*
//    * Temporary search icon.
//    */
//   const icon = document.createElement('span');

//   icon.className = 'icon icon-search';
//   icon.setAttribute('aria-hidden', 'true');

//   const iconImage = document.createElement('img');

//   iconImage.src = OPEN_ICON;
//   iconImage.dataset.iconName = 'search';
//   iconImage.alt = '';
//   iconImage.loading = 'lazy';
//   iconImage.width = 16;
//   iconImage.height = 16;

//   icon.append(iconImage);

//   /*
//    * Accessible text.
//    * Your existing icon-only button CSS can visually hide this.
//    */
//   const label = document.createElement('span');

//   label.className = 'button-label';
//   label.textContent = 'Open navigation';

//   button.append(
//     icon,
//     label,
//   );

//   container.append(button);

//   return {
//     container,
//     button,
//   };
// }

// /**
//  * Creates an inline SVG icon from the shared icon paths.
//  *
//  * @param {string} name Key of SVG_PATHS
//  * @returns {SVGElement}
//  */
// function createToolIcon(name) {
//   const wrapper = document.createElement('span');
//   wrapper.className = 'nav-tool-icon';
//   wrapper.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${SVG_PATHS[name]}</svg>`;
//   return wrapper;
// }

// /**
//  * Builds the favourite, account and cart links in code.
//  * The Favourites and Cart links show a live count.
//  *
//  * @returns {HTMLUListElement}
//  */
// function createTools() {
//   const list = document.createElement('ul');
//   list.className = 'nav-tools-list';

//   TOOL_LINKS.forEach(({
//     key, href, label, icon,
//   }) => {
//     const item = document.createElement('li');
//     const link = document.createElement('a');

//     link.className = `nav-tool nav-tool-${key}`;
//     link.href = href;
//     link.title = label;
//     link.setAttribute('aria-label', label);

//     const url = new URL(href, window.location.origin);
//     const isCurrent = window.location.pathname === url.pathname
//       && (!url.search || window.location.search === url.search);

//     if (isCurrent) {
//       link.setAttribute('aria-current', 'page');
//     }

//     const figure = document.createElement('span');
//     figure.className = 'nav-tool-figure';
//     figure.append(createToolIcon(icon));
//     link.append(figure);

//     /* Visible text, shown only in the open tablet/mobile drawer. */
//     const text = document.createElement('span');
//     text.className = 'nav-tool-label';
//     text.textContent = label;
//     link.append(text);

//     item.append(link);
//     list.append(item);

//     if (key === 'favourite' || key === 'cart') {
//       const badge = document.createElement('span');
//       badge.className = 'nav-badge';
//       badge.setAttribute('aria-hidden', 'true');
//       badge.addEventListener('animationend', () => badge.classList.remove('is-updated'));
//       figure.append(badge);

//       let previousCount = null;
//       const update = () => {
//         const user = getUser();
//         const count = key === 'favourite'
//           ? user.favorites.length
//           : user.cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

//         if (previousCount !== null && count !== previousCount && count > 0) {
//           badge.classList.remove('is-updated');
//           // Force reflow so the animation restarts on repeated changes.
//           badge.getBoundingClientRect();
//           badge.classList.add('is-updated');
//         }
//         previousCount = count;

//         badge.textContent = count > 99 ? '99+' : String(count);
//         badge.hidden = count === 0;
//         link.setAttribute(
//           'aria-label',
//           count ? `${label}, ${count} ${key === 'favourite' ? 'saved' : 'in cart'}` : label,
//         );
//       };

//       update();
//       document.addEventListener('user:change', update);
//       window.addEventListener('storage', update);
//     }
//   });

//   return list;
// }


// /**
//  * Header block decoration.
//  *
//  * @param {HTMLElement} block
//  */
// export default async function decorate(block) {
//   /*
//    * Load /nav fragment.
//    */
//   const fragment = await loadFragment('/nav');

//   if (!fragment) {
//     return;
//   }

//   /*
//    * Expected /nav structure:
//    *
//    * Section 1 = Brand
//    * Section 2 = Search
//    * (Tools are rendered by createTools)
//    */
//   const sections = [...fragment.children];

//   const brand = sections[0];
//   const search = sections[1];

//   /*
//    * Navigation wrapper.
//    */
//   const navWrapper = document.createElement('div');

//   navWrapper.className = 'nav-wrapper';

//   /*
//    * Main navigation.
//    */
//   const nav = document.createElement('nav');

//   nav.id = 'nav';

//   /*
//    * Navigation button.
//    */
//   const {
//     container: hamburger,
//     button: hamburgerButton,
//   } = createNavigationButton();

//   nav.append(hamburger);

//   /*
//    * Brand.
//    */
//   if (brand) {
//     brand.classList.add('nav-brand');

//     nav.append(brand);
//   }

//   /*
//    * Search.
//    */
//   if (search) {
//     search.classList.add(
//       'search-container',
//       'nav-sections',
//     );

//     nav.append(search);
//   }

//   /*
//    * Tools (favourite, account, cart) are built in code so the
//    * destinations and accessible names are not authored text.
//    */
//   const toolsWrapper = document.createElement('div');
//   toolsWrapper.className = 'nav-tools';
//   toolsWrapper.append(createTools());

//   nav.append(toolsWrapper);

//   /*
//    * Build final structure.
//    */
//   navWrapper.append(nav);

//   block.replaceChildren(navWrapper);

//   /*
//    * Initial responsive state.
//    */
//   updateResponsiveState(
//     nav,
//     hamburgerButton,
//   );

//   /*
//    * Open/close navigation.
//    */
//   hamburgerButton.addEventListener('click', () => {
//     /*
//      * No toggle required on desktop.
//      */
//     if (desktopMedia.matches) {
//       return;
//     }

//     const isExpanded =
//       nav.getAttribute('aria-expanded') === 'true';

//     setNavigationState(
//       nav,
//       hamburgerButton,
//       !isExpanded,
//     );
//   });

//   /*
//    * Escape closes navigation.
//    */
//   document.addEventListener('keydown', (event) => {
//     if (event.key !== 'Escape') {
//       return;
//     }

//     if (desktopMedia.matches) {
//       return;
//     }

//     const isExpanded =
//       nav.getAttribute('aria-expanded') === 'true';

//     if (!isExpanded) {
//       return;
//     }

//     setNavigationState(
//       nav,
//       hamburgerButton,
//       false,
//     );

//     hamburgerButton.focus();
//   });

//   /*
//    * Handle responsive breakpoint changes.
//    *
//    * 0 - 767px       Mobile
//    * 768 - 1199px    Tablet
//    * 1200px+         Desktop
//    */
//   desktopMedia.addEventListener('change', () => {
//     updateResponsiveState(
//       nav,
//       hamburgerButton,
//     );
//   });
// }
// export default async function decorate(block) {
//   const originalBlock = block.cloneNode(true);

//   console.log('===== HEADER BEFORE DECORATION =====');
//   console.log(originalBlock);
//   console.log(originalBlock.innerHTML);

//   // your existing code starts below
// }