export default function AlertMessage({ type = 'danger', message, onClose, className = '' }) {
  if (!message) return null;

  const iconMap = {
    success: 'bi-check-circle-fill',
    danger: 'bi-exclamation-triangle-fill',
    warning: 'bi-exclamation-circle-fill',
    info: 'bi-info-circle-fill',
  };

  return (
    <div
      className={`alert alert-${type} d-flex align-items-start gap-2 shadow-sm border-0 ${className}`}
      role="alert"
    >
      <i className={`bi ${iconMap[type] || iconMap.info} mt-1 flex-shrink-0`} />
      <div className="flex-grow-1 small">{message}</div>
      {onClose && (
        <button
          type="button"
          className="btn-close btn-sm"
          aria-label="Close"
          onClick={onClose}
        />
      )}
    </div>
  );
}
