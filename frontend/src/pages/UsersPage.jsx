import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  extractApiError,
  extractFieldErrors,
  formatDateTime,
} from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import ConfirmModal from '../components/ConfirmModal';
import DataTable from '../components/DataTable';

export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'user',
    is_active: true,
  });
  const [formErrors, setFormErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);

  // Toggle confirm modal
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/users');
      setUsers(res.data.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: '', role: 'user', is_active: true });
    setFormErrors({});
    setModalError('');
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      is_active: u.is_active === 1,
    });
    setFormErrors({});
    setModalError('');
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingUser(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError('');

    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Name is required.';
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!editingUser && !form.password) {
      nextErrors.password = 'Password is required.';
    } else if (form.password && form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormErrors({});
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        is_active: form.is_active ? 1 : 0,
      };
      if (form.password) {
        payload.password = form.password;
      }

      if (editingUser) {
        await api.put(`/users/${editingUser.id}`, payload);
        setSuccess(`User "${payload.name}" updated successfully.`);
      } else {
        await api.post('/users', payload);
        setSuccess(`User "${payload.name}" created successfully.`);
      }

      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      setFormErrors(extractFieldErrors(err));
      setModalError(extractApiError(err, 'Failed to save user.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    setError('');
    setSuccess('');
    try {
      const res = await api.patch(`/users/${toggleTarget.id}/toggle`);
      setSuccess(res.data.message || 'User status updated.');
      setToggleTarget(null);
      fetchUsers();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update user status.'));
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (row) => (
        <div>
          <div className="fw-semibold text-dark">
            {row.name}{' '}
            {row.id === currentUser?.id && (
              <span className="badge bg-light text-secondary border ms-1">You</span>
            )}
          </div>
          <div className="small text-muted">{row.email}</div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <span
          className={`badge rounded-pill px-2 py-1 ${
            row.role === 'admin'
              ? 'badge-soft-primary'
              : 'badge-soft-secondary'
          }`}
        >
          {row.role === 'admin' ? 'Admin' : 'User'}
        </span>
      ),
    },
    {
      key: 'lead_count',
      label: 'Leads Created',
      render: (row) => <span className="fw-medium">{row.lead_count}</span>,
    },
    {
      key: 'is_active',
      label: 'Account Status',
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
      key: 'created_at',
      label: 'Created At',
      render: (row) => (
        <span className="small text-muted text-nowrap">
          {formatDateTime(row.created_at)}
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
            title="Edit user"
            onClick={() => openEditModal(row)}
          >
            <i className="bi bi-pencil" />
          </button>
          <button
            type="button"
            className={`btn ${
              row.is_active === 1 ? 'btn-outline-danger' : 'btn-outline-success'
            }`}
            title={row.is_active === 1 ? 'Deactivate user' : 'Activate user'}
            disabled={row.id === currentUser?.id}
            onClick={() => setToggleTarget(row)}
          >
            <i
              className={`bi ${
                row.is_active === 1 ? 'bi-person-slash' : 'bi-person-check'
              }`}
            />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">User Management</h4>
          <p className="text-muted small mb-0">
            Admin only — add accounts, update roles, and activate or deactivate users.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
          <i className="bi bi-person-plus me-1" />
          Add User
        </button>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="lms-card overflow-hidden">
        <DataTable
          columns={columns}
          rows={users}
          loading={loading}
          emptyIcon="bi-people"
          emptyTitle="No users found"
        />
      </div>

      {/* Add / Edit User Modal */}
      {modalOpen && (
        <div className="lms-modal-backdrop" role="dialog" aria-modal="true" onClick={closeModal}>
          <div
            className="lms-modal-dialog"
            style={{ maxWidth: 480 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="mb-0 fw-semibold">
                {editingUser ? 'Edit User' : 'Add New User'}
              </h6>
              <button
                type="button"
                className="btn-close"
                disabled={saving}
                onClick={closeModal}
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
                    Full Name <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    className={`form-control form-control-sm ${
                      formErrors.name ? 'is-invalid' : ''
                    }`}
                    value={form.name}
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
                  <label className="form-label small fw-medium">
                    Email <span className="text-danger">*</span>
                  </label>
                  <input
                    type="email"
                    className={`form-control form-control-sm ${
                      formErrors.email ? 'is-invalid' : ''
                    }`}
                    value={form.email}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, email: e.target.value }));
                      if (formErrors.email) setFormErrors((p) => ({ ...p, email: '' }));
                    }}
                  />
                  {formErrors.email && (
                    <div className="invalid-feedback">{formErrors.email}</div>
                  )}
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-medium">
                    Password{' '}
                    {editingUser ? (
                      <span className="text-muted">(leave blank to keep unchanged)</span>
                    ) : (
                      <span className="text-danger">*</span>
                    )}
                  </label>
                  <input
                    type="password"
                    className={`form-control form-control-sm ${
                      formErrors.password ? 'is-invalid' : ''
                    }`}
                    value={form.password}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, password: e.target.value }));
                      if (formErrors.password) setFormErrors((p) => ({ ...p, password: '' }));
                    }}
                    placeholder={editingUser ? 'Enter new password (optional)' : 'Min. 6 characters'}
                  />
                  {formErrors.password && (
                    <div className="invalid-feedback">{formErrors.password}</div>
                  )}
                </div>

                <div className="row g-3 align-items-center">
                  <div className="col-6">
                    <label className="form-label small fw-medium">Role</label>
                    <select
                      className="form-select form-select-sm"
                      value={form.role}
                      disabled={editingUser?.id === currentUser?.id}
                      onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="col-6 pt-3">
                    <div className="form-check form-switch">
                      <input
                        id="userActiveSwitch"
                        type="checkbox"
                        className="form-check-input"
                        checked={form.is_active}
                        disabled={editingUser?.id === currentUser?.id}
                        onChange={(e) =>
                          setForm((p) => ({ ...p, is_active: e.target.checked }))
                        }
                      />
                      <label htmlFor="userActiveSwitch" className="form-check-label small">
                        Active account
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 px-4 py-3 border-top bg-light rounded-bottom">
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  disabled={saving}
                  onClick={closeModal}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving && <span className="spinner-border spinner-border-sm me-2" />}
                  {editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirm Modal */}
      <ConfirmModal
        show={Boolean(toggleTarget)}
        title={toggleTarget?.is_active === 1 ? 'Deactivate User' : 'Activate User'}
        message={
          toggleTarget
            ? toggleTarget.is_active === 1
              ? `Deactivate "${toggleTarget.name}"? They will no longer be able to log in or access API endpoints.`
              : `Re-activate "${toggleTarget.name}" so they can log in again?`
            : ''
        }
        confirmText={toggleTarget?.is_active === 1 ? 'Deactivate' : 'Activate'}
        confirmVariant={toggleTarget?.is_active === 1 ? 'danger' : 'success'}
        loading={toggling}
        onConfirm={handleToggleActive}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
