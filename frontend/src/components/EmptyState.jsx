export default function EmptyState({ icon = 'bi-inbox', title = 'No records found', description, action }) {
  return (
    <div className="text-center py-5 px-3">
      <div
        className="d-inline-flex align-items-center justify-content-center rounded-circle bg-light text-secondary mb-3"
        style={{ width: 64, height: 64 }}
      >
        <i className={`bi ${icon} fs-2`} />
      </div>
      <h6 className="fw-semibold text-dark mb-1">{title}</h6>
      {description && <p className="text-muted small mb-3 mx-auto" style={{ maxWidth: 400 }}>{description}</p>}
      {action}
    </div>
  );
}
