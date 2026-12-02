let placeholdersRequest;

async function loadPlaceholders() {
  const codeBasePath = window.hlx?.codeBasePath || '';
  const url = `${codeBasePath.replace(/\/$/, '')}/sheets/placeholders.json`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Commerce placeholders request failed: ${response.status}`);
  }

  return response.json();
}

/**
 * Reads a named commerce sheet from the multi-sheet placeholders JSON.
 * @param {string} sheetName Sheet name in placeholders.json
 * @returns {Promise<Object<string, string>>}
 */
export default async function getCommercePlaceholders(sheetName) {
  placeholdersRequest ||= loadPlaceholders().catch((error) => {
    // eslint-disable-next-line no-console
    console.error('Unable to load commerce placeholders.', error);
    return null;
  });

  const placeholders = await placeholdersRequest;
  if (!placeholders) return {};

  const rows = placeholders[sheetName]?.data;

  if (!Array.isArray(rows)) {
    // eslint-disable-next-line no-console
    console.warn(`Commerce placeholder sheet "${sheetName}" was not found.`);
    return {};
  }

  return rows.reduce((values, row) => {
    if (!row || typeof row !== 'object') return values;

    const key = row.key || row.Key;
    const value = row.value !== undefined ? row.value : row.Text;

    if (typeof key === 'string' && key.trim() && value !== undefined && value !== null) {
      values[key.trim().toLowerCase()] = String(value).trim();
    }

    return values;
  }, {});
}
