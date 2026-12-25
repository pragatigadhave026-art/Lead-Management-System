export default function LeadFilters({
  search,
  statusId,
  perPage,
  statuses,
  onSearchChange,
  onStatusChange,
  onPerPageChange,
  onReset,
  hasActiveFilters,
}) {
  return (
    <div className="row g-2 align-items-end">
      <div className="col-12 col-md-5 col-lg-5">
        <label className="form-label small fw-medium text-muted mb-1">
          Search by name or phone
        </label>
        <div className="input-group input-group-sm">
          <span className="input-group-text bg-white text-muted">
            <i className="bi bi-search" />
          </span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="e.g. Aarav or 9876543210"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
            >
              <i className="bi bi-x" />
            </button>
          )}
        </div>
      </div>

      <div className="col-7 col-md-4 col-lg-3">
        <label className="form-label small fw-medium text-muted mb-1">Status</label>
        <select
          className="form-select form-select-sm"
          value={statusId}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {statuses.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="col-5 col-md-3 col-lg-2">
        <label className="form-label small fw-medium text-muted mb-1">Per page</label>
        <select
          className="form-select form-select-sm"
          value={perPage}
          onChange={(e) => onPerPageChange(Number(e.target.value))}
        >
          <option value={5}>5 rows</option>
          <option value={10}>10 rows</option>
          <option value={25}>25 rows</option>
          <option value={50}>50 rows</option>
        </select>
      </div>

      <div className="col-12 col-lg-2 d-flex justify-content-lg-end">
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm w-100"
          onClick={onReset}
          disabled={!hasActiveFilters}
        >
          <i className="bi bi-arrow-counterclockwise me-1" />
          Reset
        </button>
      </div>
    </div>
  );
}
