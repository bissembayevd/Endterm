/** "Showing 11–20 of 24 teams · Page 2 of 3" for one page of a server-side directory. */
export default function ResultsSummary({ data, noun }) {
  const pageCount = Math.max(1, Math.ceil(data.total / data.pageSize));
  const start = (data.page - 1) * data.pageSize;
  return <p className="directory-summary" role="status">
    Showing {start + 1}–{start + data.items.length} of {data.total} {noun} · Page {data.page} of {pageCount}
  </p>;
}
