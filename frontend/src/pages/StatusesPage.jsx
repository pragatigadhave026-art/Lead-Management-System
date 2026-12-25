import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import {
  STATUS_COLORS,
  extractApiError,
  extractFieldErrors,
} from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import ConfirmModal from '../components/ConfirmModal';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';

export default function StatusesPage() {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', color: 'primary', is_active: true });
  const [formErrors, setFormErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStatuses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/statuses?all=1');
      setStatuses(res.data.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch lead statuses.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatuses();
  }, [fetchStatuses]);

  const openCreateModal = () => {
    setEditing(null);
    setForm({ name: '', color: 'primary', is_active: true });
    setFormErrors({});
    setModalError('');
    setModalOpen(true);
  };

  const openEditModal = (st) => {
    setEditing(st);
    setForm({ name: st.name, color: st.color || 'secondary', is_active: st.is_active === 1 });
    setFormErrors({});
    setModalError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');

    if (!form.name.trim()) {
      setFormErrors({ name: 'Status name is required.' });
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        color: form.color,
        is_active: form.is_active ? 1 : 0,
      };
      if (editing) {
        await api.put(`/statuses/${editing.id}`, payload);
        setSuccess(`Status "${payload.name}" updated successfully.`);
      } else {
        await api.post('/statuses', payload);
        setSuccess(`Status "${payload.name}" created successfully.`);
      }
      setModalOpen(false);
      fetchStatuses();
    } catch (err) {
      setFormErrors(extractFieldErrors(err));
      setModalError(extractApiError(err, 'Failed to save status.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (st) => {
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/statuses/${st.id}/toggle`);
      setSuccess(res.data.message || 'Status updated.');
      fetchStatuses();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update status.'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/statuses/${deleteTarget.id}`);
      setSuccess(`Status "${deleteTarget.name}" deleted successfully.`);
      setDeleteTarget(null);
      fetchStatuses();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete status.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: 'id',
      label: 'ID',
      render: (row) => <span className="text-muted small">#{row.id}</span>,
    },
    {
      key: 'name',
      label: 'Status Preview',
      render: (row) => <StatusBadge name={row.name} color={row.color} />,
    },
    {
      key: 'lead_count',
      label: 'Assigned Leads',
      render: (row) => <span className="fw-medium">{row.lead_count}</span>,
    },
    {
      key: 'is_active',
      label: 'State',
      render: (row) => (
        <span
          className={`badge rounded-pill px-2 py-1 ${
            row.is_active === 1 ? 'badge-soft-success' : 'badge-soft-danger'
          }`}
        >
          {row.is_active === 1 ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end',
      cellClassName: 'text-end text-nowrap',
      render: (row) => (
        <div className="btn-group btn-group-sm">
          <button
            type="button"
            className="btn btn-outline-secondary"
            title="Edit status"
            onClick={() => openEditModal(row)}
          >
            <i className="bi bi-pencil" />
          </button>
          <button
            type="button"
            className={`btn ${
              row.is_active === 1 ? 'btn-outline-warning' : 'btn-outline-success'
            }`}
            title={row.is_active === 1 ? 'Deactivate status' : 'Activate status'}
            onClick={() => handleToggle(row)}
          >
            <i className={`bi ${row.is_active === 1 ? 'bi-pause-circle' : 'bi-play-circle'}`} />
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            title="Delete status"
            onClick={() => setDeleteTarget(row)}
          >
            <i className="bi bi-trash" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Lead Status Management</h4>
          <p className="text-muted small mb-0">
            Admin only — manage available lead statuses. Statuses assigned to leads can be
            deactivated instead of deleted.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
          <i className="bi bi-plus-lg me-1" />
          Add Status
        </button>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="lms-card overflow-hidden">
        <DataTable
          columns={columns}
          rows={statuses}
          loading={loading}
          emptyIcon="bi-tags"
          emptyTitle="No lead statuses found"
        />
      </div>

      {/* Add / Edit Status Modal */}
      {modalOpen && (
        <div
          className="lms-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="lms-modal-dialog"
            style={{ maxWidth: 440 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-semibold">
                {editing ? 'Edit Status' : 'Add New Status'}
              </h6>
              <button
                type="button"
                className="btn-close"
                disabled={saving}
                onClick={() => setModalOpen(false)}
              />
            </div>

            <form onSubmit={handleSave} noValidate>
              <div className="px-4 py-3">
                <AlertMessage
                  type="danger"
                  message={modalError}
                  onClose={() => setModalError('')}
                />

                <div className="mb-3">
                  <label className="form-label small fw-medium">
                    Status Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control form-control-sm ${
                      formErrors.name ? 'is-invalid' : ''
                    }`}
                    value={form.name}
                    placeholder="e.g. Qualified"
                    onChange={(e) => {
                      setForm((p) => ({ ...p, name: e.target.value }));
                      if (formErrors.name) setFormErrors((p) => ({ ...p, name: '' }));
                    }}
                  />
                  {formErrors.name && (
                    <div className="invalid-feedback">{formErrors.name}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-medium">Badge Color</label>
                  <select
                    className="form-select form-select-sm"
                    value={form.color}
                    onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))}
                  >
                    {STATUS_COLORS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <div className="mt-2">
                    <span className="small text-muted me-2">Preview:</span>
                    <StatusBadge name={form.name || 'Status'} color={form.color} />
                  </div>
                </div>

                <div className="form-check form-switch">
                  <input
                    id="statusActiveSwitch"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, is_active: e.target.checked }))
                    }
                  />
                  <label htmlFor="statusActiveSwitch" className="form-check-label small">
                    Active (selectable on leads)
                  </label>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 px-4 py-3 border-top bg-light rounded-bottom">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving && <span className="spinner-border spinner-border-sm me-2" />}
                  {editing ? 'Save Changes' : 'Create Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Status"
        message={
          deleteTarget
            ? `Delete status "${deleteTarget.name}"? If it is assigned to any existing leads or follow-up records, deletion will be blocked and you can deactivate it instead.`
            : ''
        }
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
