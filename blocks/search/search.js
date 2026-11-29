import { createInput } from '../form-control/form-control.js';

const SEARCH_INDEX_URL = '/query-index.json?limit=1000';
const MAX_RESULTS = 10;
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

let searchIndexPromise;
let inputId = 0;
function createSearchIcon() {
  const icon = document.createElement('span');

  icon.className = 'search-icon';
  icon.setAttribute('aria-hidden', 'true');

  const svg = document.createElementNS(
    SVG_NAMESPACE,
    'svg',
  );

  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '24');
  svg.setAttribute('height', '24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('focusable', 'false');

  const lens = document.createElementNS(
    SVG_NAMESPACE,
    'circle',
  );

  lens.setAttribute('cx', '10.8');
  lens.setAttribute('cy', '10.8');
  lens.setAttribute('r', '7.3');

  const handle = document.createElementNS(
    SVG_NAMESPACE,
    'path',
  );

  handle.setAttribute(
    'd',
    'm16.2 16.2 4.8 4.8',
  );

  svg.append(
    lens,
    handle,
  );

  icon.append(svg);

  return icon;
}
const SUGGESTION_PATH = /^\/(category|product)\/([^/]+)$/;

function slugToLabel(slug) {
  return decodeURIComponent(slug)
    .split('-')
    .map((word) => (/\d/.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
}

function loadSuggestions() {
  if (!searchIndexPromise) {
    searchIndexPromise = fetch(SEARCH_INDEX_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`Search index ${response.status}`);
        return response.json();
      })
      .then(({ data }) => data.reduce((suggestions, { path }) => {
        const match = SUGGESTION_PATH.exec(path);
        if (match) {
          const [, type, slug] = match;
          suggestions.push({ path, type, label: slugToLabel(slug) });
        }
        return suggestions;
      }, []))
      .catch(() => {
        searchIndexPromise = undefined;
        return [];
      });
  }
  return searchIndexPromise;
}

function findSuggestions(suggestions, term) {
  const query = term.toLowerCase();
  return suggestions
    .filter(({ label }) => label.toLowerCase().includes(query))
    .slice(0, MAX_RESULTS);
}

function createSuggestion({ path, type, label }) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'search-result';
  link.href = path;

  const name = document.createElement('span');
  name.className = 'search-result-name';
  name.textContent = label;

  const kind = document.createElement('span');
  kind.className = 'search-result-type';
  kind.textContent = type === 'category' ? 'Category' : 'Product';

  link.append(name, kind);
  item.append(link);
  return item;
}

export default function decorate(block) {
  inputId += 1;

  const inputElementId =
    `search-input-${inputId}`;

  const statusElementId =
    `search-status-${inputId}`;

  const form = document.createElement('form');

  form.className = 'search-form';
  form.setAttribute('role', 'search');
  form.noValidate = true;

  const label = document.createElement('label');

  label.className =
    'search-label visually-hidden';

  label.htmlFor = inputElementId;

  label.textContent =
    'Search products, brands, and more';

  const searchField =
    document.createElement('div');

  searchField.className =
    'search-field sm';

  const icon = createSearchIcon();

  const { input } = createInput({
    id: inputElementId,
    name: 'search',
    type: 'search',
    placeholder:
      'Search for Products, Brands and More',
    ariaLabel:
      'Search products, brands, and more',
    autocomplete: 'off',
  });

  input.spellcheck = false;
  input.enterKeyHint = 'search';

  input.setAttribute(
    'aria-describedby',
    statusElementId,
  );

  const submit =
    document.createElement('button');

  submit.className = 'visually-hidden';
  submit.type = 'submit';
  submit.textContent = 'Search';

  const panel =
    document.createElement('div');

  panel.className = 'search-results';
  panel.hidden = true;

  const list =
    document.createElement('ul');

  list.className = 'search-list';

  list.setAttribute(
    'aria-label',
    'Search suggestions',
  );

  const status =
    document.createElement('p');

  status.id = statusElementId;
  status.className = 'search-status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  panel.append(list, status);

  searchField.append(
    icon,
    input,
  );

  form.append(
    label,
    searchField,
    submit,
  );

  block.replaceChildren(
    form,
    panel,
  );

  let matches = [];

  const clearResults = () => {
    matches = [];
    list.replaceChildren();
    status.textContent = '';
    panel.hidden = true;
  };

  const showResults = (term, found) => {
    matches = found;
    list.replaceChildren(...found.map(createSuggestion));
    status.textContent = found.length ? '' : `No record found for "${term}"`;
    panel.hidden = false;
  };

  const updateResults = async () => {
    const term = input.value.trim();
    if (!term) {
      clearResults();
      return;
    }

    const found = findSuggestions(await loadSuggestions(), term);
    if (input.value.trim() !== term) return;

    showResults(term, found);
  };

  input.addEventListener('input', updateResults);

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') clearResults();
  });

  document.addEventListener('click', (event) => {
    if (!block.contains(event.target)) clearResults();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (!term) return;

    if (!matches.length) {
      showResults(term, findSuggestions(await loadSuggestions(), term));
    }
    if (matches.length) {
      window.location.assign(matches[0].path);
    }
  });
}