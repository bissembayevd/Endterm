/**
 * Splits an already filtered list into one page. The page number is clamped to the valid range.
 * @returns {{ items: any[], total: number, page: number, pageCount: number, start: number }}
 */
export function paginate(items, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.max(1, Math.min(page, pageCount));
  const start = (currentPage - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page: currentPage, pageCount, start };
}
