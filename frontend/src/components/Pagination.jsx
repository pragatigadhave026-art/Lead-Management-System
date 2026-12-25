export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.total === 0) return null;

  const { current_page: page, per_page: perPage, total, total_pages: totalPages } = meta;
  const start = (page - 1) * perPage + 1;
  const end = Math.min(page * perPage, total);

  const getPages = () => {
    const pages = [];
    const maxButtons = 5;
    let first = Math.max(1, page - Math.floor(maxButtons / 2));
    let last = Math.min(totalPages, first + maxButtons - 1);
    first = Math.max(1, last - maxButtons + 1);

    for (let i = first; i <= last; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 px-3 py-3 border-top">
      <div className="small text-muted">
        Showing <span className="fw-semibold text-dark">{start}</span> to{' '}
        <span className="fw-semibold text-dark">{end}</span> of{' '}
        <span className="fw-semibold text-dark">{total}</span> leads (Page {page} of {totalPages})
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pagination">
          <ul className="pagination pagination-sm mb-0">
            <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
              <button
                className="page-link"
                type="button"
                onClick={() => onPageChange(page - 1)}
                disabled={page <= 1}
              >
                <i className="bi bi-chevron-left" />
              </button>
            </li>

            {getPages().map((p) => (
              <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
                <button className="page-link" type="button" onClick={() => onPageChange(p)}>
                  {p}
                </button>
              </li>
            ))}

            <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
              <button
                className="page-link"
                type="button"
                onClick={() => onPageChange(page + 1)}
                disabled={page >= totalPages}
              >
                <i className="bi bi-chevron-right" />
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
