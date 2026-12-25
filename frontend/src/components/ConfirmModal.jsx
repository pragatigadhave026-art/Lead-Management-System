import { useEffect } from 'react';

export default function ConfirmModal({
  show,
  title = 'Confirm Action',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  confirmVariant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!show) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !loading) onCancel?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [show, loading, onCancel]);

  if (!show) return null;

  return (
    <div className="lms-modal-backdrop" role="dialog" aria-modal="true" onClick={() => !loading && onCancel?.()}>
      <div
        className="lms-modal-dialog"
        style={{ maxWidth: 440 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
          <h6 className="mb-0 fw-semibold">{title}</h6>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            disabled={loading}
            onClick={onCancel}
          />
        </div>
        <div className="px-4 py-3 text-secondary small">{message}</div>
        <div className="d-flex justify-content-end gap-2 px-4 py-3 border-top bg-light rounded-bottom">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            disabled={loading}
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn btn-${confirmVariant} btn-sm`}
            disabled={loading}
            onClick={onConfirm}
          >
            {loading && <span className="spinner-border spinner-border-sm me-2" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
