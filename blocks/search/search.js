import {
  createOptimizedPicture,
  decorateIcons,
} from '../../scripts/aem.js';

const searchParams = new URLSearchParams(window.location.search);
const searchPlaceholders = {
  searchNoResults: 'No results found.',
  searchPlaceholder: 'Search products',
  searchUnavailable: 'Search is temporarily unavailable.',
};
const queryIndexRequests = new Map();

function findNextHeading(el) {
  let preceedingEl = el.parentElement.previousElement || el.parentElement.parentElement;
  let h = 'H2';
  while (preceedingEl) {
    const lastHeading = [...preceedingEl.querySelectorAll('h1, h2, h3, h4, h5, h6')].pop();
    if (lastHeading) {
      const level = parseInt(lastHeading.nodeName[1], 10);
      h = level < 6 ? `H${level + 1}` : 'H6';
      preceedingEl = false;
    } else {
      preceedingEl = preceedingEl.previousElement || preceedingEl.parentElement;
    }
  }
  return h;
}

function highlightTextElements(terms, elements) {
  elements.forEach((element) => {
    if (!element || !element.textContent) return;

    const matches = [];
    const { textContent } = element;
    terms.forEach((term) => {
      let start = 0;
      let offset = textContent.toLowerCase().indexOf(term.toLowerCase(), start);
      while (offset >= 0) {
        matches.push({ offset, term: textContent.substring(offset, offset + term.length) });
        start = offset + term.length;
        offset = textContent.toLowerCase().indexOf(term.toLowerCase(), start);
      }
    });

    if (!matches.length) {
      return;
    }

    matches.sort((a, b) => a.offset - b.offset);
    let currentIndex = 0;
    const fragment = matches.reduce((acc, { offset, term }) => {
      if (offset < currentIndex) return acc;
      const textBefore = textContent.substring(currentIndex, offset);
      if (textBefore) {
        acc.appendChild(document.createTextNode(textBefore));
      }
      const markedTerm = document.createElement('mark');
      markedTerm.textContent = term;
      acc.appendChild(markedTerm);
      currentIndex = offset + term.length;
      return acc;
    }, document.createDocumentFragment());
    const textAfter = textContent.substring(currentIndex);
    if (textAfter) {
      fragment.appendChild(document.createTextNode(textAfter));
    }
    element.innerHTML = '';
    element.appendChild(fragment);
  });
}

export function fetchData(source) {
  if (!queryIndexRequests.has(source)) {
    const request = fetch(source, { headers: { Accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Query index request failed: ${response.status}`);
        }
        return response.json();
      })
      .then((json) => {
        if (!Array.isArray(json.columns) || !Array.isArray(json.data)) {
          throw new Error('Query index response must contain columns and data arrays.');
        }
        return json.data;
      })
      .catch((error) => {
        queryIndexRequests.delete(source);
        // eslint-disable-next-line no-console
        console.error(`Unable to load query index "${source}".`, error);
        return null;
      });

    queryIndexRequests.set(source, request);
  }

  return queryIndexRequests.get(source);
}

function renderResult(result, searchTerms, titleTag, isDropdown) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = result.path;
  if (result.image) {
    const wrapper = document.createElement('div');
    wrapper.className = 'search-result-image';
    const pic = createOptimizedPicture(result.image, '', false, [{ width: '375' }]);
    wrapper.append(pic);
    a.append(wrapper);
  }
  const resultTitle = isDropdown ? result.name || result.title : result.title;
  if (resultTitle) {
    const title = document.createElement(titleTag);
    title.className = 'search-result-title';
    if (isDropdown) {
      title.textContent = resultTitle;
      highlightTextElements(searchTerms, [title]);
    } else {
      const link = document.createElement('a');
      link.href = result.path;
      link.textContent = resultTitle;
      highlightTextElements(searchTerms, [link]);
      title.append(link);
    }
    a.append(title);
  }

  if (isDropdown) {
    const pathSegments = String(result.path || '').split('/').filter(Boolean);
    const category = result.category
      || (['products', 'category'].includes(pathSegments[0]) ? pathSegments[1] : '');

    if (category) {
      const categoryLabel = String(category).toLowerCase() === 'mobile'
        ? 'Mobiles'
        : String(category)
          .replace(/-/g, ' ')
          .replace(/\b\w/g, (letter) => letter.toUpperCase());
      const categoryLine = document.createElement('p');
      categoryLine.textContent = `in ${categoryLabel}`;
      highlightTextElements(searchTerms, [categoryLine]);
      a.append(categoryLine);
    }
  } else if (result.description) {
    const description = document.createElement('p');
    description.textContent = result.description;
    highlightTextElements(searchTerms, [description]);
    a.append(description);
  }
  li.append(a);
  return li;
}

function clearSearchResults(block) {
  const searchResults = block.querySelector('.search-results');
  searchResults.innerHTML = '';
}

function clearSearch(block) {
  clearSearchResults(block);
  if (window.history.replaceState) {
    const url = new URL(window.location.href);
    url.search = '';
    searchParams.delete('q');
    window.history.replaceState({}, '', url.toString());
  }
}

async function renderResults(block, config, filteredData, searchTerms) {
  clearSearchResults(block);
  const searchResults = block.querySelector('.search-results');
  const headingTag = searchResults.dataset.h;

  if (filteredData.length) {
    searchResults.classList.remove('no-results');
    filteredData.forEach((result) => {
      const li = renderResult(
        result,
        searchTerms,
        headingTag,
        block.classList.contains('search-dropdown'),
      );
      searchResults.append(li);
    });
  } else {
    const noResultsMessage = document.createElement('li');
    searchResults.classList.add('no-results');
    noResultsMessage.textContent = config.placeholders.searchNoResults || 'No results found.';
    searchResults.append(noResultsMessage);
  }
}

function compareFound(hit1, hit2) {
  return hit1.minIdx - hit2.minIdx;
}

function filterData(searchTerms, data, isDropdown) {
  const foundInHeader = [];
  const foundInMeta = [];

  data.forEach((result) => {
    let minIdx = -1;
    const header = isDropdown
      ? result.header || result.name || result.title || ''
      : result.header || result.title || '';

    searchTerms.forEach((term) => {
      const idx = header.toLowerCase().indexOf(term);
      if (idx < 0) return;
      if (minIdx < idx) minIdx = idx;
    });

    if (minIdx >= 0) {
      foundInHeader.push({ minIdx, result });
      return;
    }

    const dropdownMetaContents = [
      result.title,
      result.name,
      result.category,
      result.description,
      result.path,
    ].filter(Boolean).join(' ').toLowerCase();
    const defaultMetaContents = [
      result.title,
      result.description,
      String(result.path || '').split('/').pop(),
    ].filter(Boolean).join(' ').toLowerCase();
    const metaContents = isDropdown ? dropdownMetaContents : defaultMetaContents;
    searchTerms.forEach((term) => {
      const idx = metaContents.indexOf(term);
      if (idx < 0) return;
      if (minIdx < idx) minIdx = idx;
    });

    if (minIdx >= 0) {
      foundInMeta.push({ minIdx, result });
    }
  });

  return [
    ...foundInHeader.sort(compareFound),
    ...foundInMeta.sort(compareFound),
  ].map((item) => item.result);
}

async function handleSearch(e, block, config) {
  const searchValue = e.target.value;
  searchParams.set('q', searchValue);
  if (window.history.replaceState) {
    const url = new URL(window.location.href);
    url.search = searchParams.toString();
    window.history.replaceState({}, '', url.toString());
  }

  if (searchValue.length < 3) {
    clearSearch(block);
    return;
  }
  const searchTerms = searchValue.toLowerCase().split(/\s+/).filter((term) => !!term);

  const data = await fetchData(config.source);
  if (block.querySelector('.search-input').value !== searchValue) return;
  if (!data) {
    clearSearchResults(block);
    const searchResults = block.querySelector('.search-results');
    const unavailableMessage = document.createElement('li');
    unavailableMessage.textContent = config.placeholders.searchUnavailable;
    searchResults.append(unavailableMessage);
    return;
  }

  const filteredData = filterData(searchTerms, data, block.classList.contains('search-dropdown'));
  await renderResults(block, config, filteredData, searchTerms);
}

function searchResultsContainer(block) {
  const results = document.createElement('ul');
  results.className = 'search-results';
  results.dataset.h = findNextHeading(block);

  // add ARIA live region for screen reader announcements
  results.setAttribute('role', 'status');
  results.setAttribute('aria-live', 'polite');
  results.setAttribute('aria-atomic', true);

  return results;
}

function searchInput(block, config) {
  const input = document.createElement('input');
  input.setAttribute('type', 'search');
  input.className = 'search-input';

  const searchPlaceholder = config.placeholders.searchPlaceholder || 'Search...';
  input.placeholder = searchPlaceholder;
  input.setAttribute('aria-label', searchPlaceholder);

  input.addEventListener('input', (e) => {
    handleSearch(e, block, config);
  });

  input.addEventListener('keyup', (e) => { if (e.code === 'Escape') { clearSearch(block); } });

  return input;
}

function searchIcon() {
  const icon = document.createElement('span');
  icon.classList.add('icon', 'icon-search');
  return icon;
}

function searchBox(block, config) {
  const box = document.createElement('div');
  box.classList.add('search-box');
  box.append(
    searchIcon(),
    searchInput(block, config),
  );

  return box;
}

export default async function decorate(block) {
  const source = block.querySelector('a[href]') ? block.querySelector('a[href]').href : '/query-index.json';
  block.innerHTML = '';
  block.append(
    searchBox(block, { source, placeholders: searchPlaceholders }),
    searchResultsContainer(block),
  );

  if (searchParams.get('q')) {
    const input = block.querySelector('input');
    input.value = searchParams.get('q');
    input.dispatchEvent(new Event('input'));
  }

  decorateIcons(block);
}