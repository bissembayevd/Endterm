// Reads and writes directory filters (search, filters, sort, page) as URL query parameters.
// `fields` describes each parameter: { default, choices?, number?, max? }.
// Unknown or invalid values fall back to the default, so a hand-edited URL never breaks a page.

export function readQuery(params, fields) {
  const query = {};
  for (const [name, field] of Object.entries(fields)) {
    const raw = params.get(name);
    if (field.number) {
      const value = Number(raw);
      const valid = field.choices ? field.choices.includes(value) : Number.isSafeInteger(value) && value > 0;
      query[name] = raw !== null && valid ? value : field.default;
    } else if (field.choices) {
      query[name] = field.choices.includes(raw) ? raw : field.default;
    } else {
      query[name] = (raw ?? field.default).trim().slice(0, field.max ?? 128);
    }
  }
  return query;
}

/**
 * Serializes a query in a stable order. Without includeDefaults the URL stays short;
 * with includeDefaults the string is used as the API request (and as a React key).
 */
export function writeQuery(values, fields, includeDefaults = false) {
  const params = new URLSearchParams();
  for (const [name, field] of Object.entries(fields)) {
    const value = values[name] ?? field.default;
    if (value === '') continue;
    if (includeDefaults || value !== field.default) params.set(name, value);
  }
  return params.toString();
}
