import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import {
  extractApiError,
  extractFieldErrors,
  formatDate,
  formatDateTime,
} from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import ConfirmModal from '../components/ConfirmModal';
import EmptyState from '../components/EmptyState';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';

export default function LeadDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.message || '');

  // Follow-up form state
  const [updateForm, setUpdateForm] = useState({
    status_id: '',
    message: '',
    next_interaction_date: '',
  });
  const [formErrors, setFormErrors] = useState({});
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  // Delete modal
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadLeadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leadRes, statusRes] = await Promise.all([
        api.get(`/leads/${id}`),
        api.get('/statuses'),
      ]);
      const leadData = leadRes.data.data;
      let statusList = statusRes.data.data || [];

      if (leadData.status_id && !statusList.some((s) => s.id === leadData.status_id)) {
        statusList = [
          ...statusList,
          {
            id: leadData.status_id,
            name: leadData.status_name,
            color: leadData.status_color,
            is_active: 0,
          },
        ];
      }

      setLead(leadData);
      setStatuses(statusList);
      setUpdateForm((prev) => ({
        ...prev,
        status_id: String(leadData.status_id || statusList[0]?.id || ''),
      }));
    } catch (err) {
      setError(extractApiError(err, 'Unable to load lead details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadLeadDetails();
  }, [loadLeadDetails]);

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const nextErrors = {};
    if (!updateForm.status_id) {
      nextErrors.status_id = 'Please select a status.';
    }
    if (!updateForm.message.trim()) {
      nextErrors.message = 'Please enter a note about the call or follow-up.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormErrors({});
    setSubmittingUpdate(true);
    try {
      const res = await api.post(`/leads/${id}/updates`, {
        status_id: Number(updateForm.status_id),
        message: updateForm.message.trim(),
        next_interaction_date: updateForm.next_interaction_date || '',
      });
      setLead(res.data.data);
      setUpdateForm({
        status_id: String(res.data.data.status_id),
        message: '',
        next_interaction_date: '',
      });
      setSuccess('Follow-up update recorded successfully.');
    } catch (err) {
      setFormErrors(extractFieldErrors(err));
      setError(extractApiError(err, 'Failed to add follow-up update.'));
    } finally {
      setSubmittingUpdate(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/leads/${id}`);
      navigate('/leads', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete lead.'));
      setShowDelete(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Loading lead details..." />;
  }

  if (!lead) {
    return (
      <div>
        <Link to="/leads" className="small text-decoration-none d-inline-block mb-3">
          <i className="bi bi-arrow-left me-1" />
          Back to Leads
        </Link>
        <AlertMessage type="danger" message={error || 'Lead not found.'} />
      </div>
    );
  }

  const updates = lead.updates || [];

  return (
    <div>
      {/* Breadcrumb & Header */}
      <div className="mb-3">
        <Link to="/leads" className="small text-decoration-none">
          <i className="bi bi-arrow-left me-1" />
          Back to Leads
        </Link>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {/* Lead Summary Card */}
      <div className="lms-card p-4 mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="badge bg-light text-secondary border">Lead #{lead.id}</span>
              <StatusBadge name={lead.status_name} color={lead.status_color} />
            </div>
            <h4 className="fw-bold mb-1">{lead.name}</h4>
            <div className="text-muted fs-6">
              <i className="bi bi-telephone-fill text-primary me-2" />
              <span className="fw-medium text-dark">
                {lead.country_code} {lead.phone}
              </span>
            </div>
          </div>

          <div className="d-flex gap-2">
            <Link to={`/leads/${lead.id}/edit`} className="btn btn-outline-primary btn-sm">
              <i className="bi bi-pencil me-1" />
              Edit Lead
            </Link>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm"
              onClick={() => setShowDelete(true)}
            >
              <i className="bi bi-trash me-1" />
              Delete
            </button>
          </div>
        </div>

        <hr className="my-3" />

        <div className="row g-3 small">
          <div className="col-6 col-md-3">
            <div className="text-muted">Created By</div>
            <div className="fw-semibold text-dark">{lead.creator_name}</div>
            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
              {lead.creator_email}
            </div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted">Country Code</div>
            <div className="fw-semibold text-dark">{lead.country_code}</div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted">Created At</div>
            <div className="fw-semibold text-dark">{formatDateTime(lead.created_at)}</div>
          </div>
          <div className="col-6 col-md-3">
            <div className="text-muted">Last Updated</div>
            <div className="fw-semibold text-dark">{formatDateTime(lead.updated_at)}</div>
          </div>
        </div>
      </div>

      {/* Follow-up Form + Activity History */}
      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="lms-card p-4">
            <h6 className="fw-bold mb-1">
              <i className="bi bi-chat-left-text text-primary me-2" />
              Add Follow-up Update
            </h6>
            <p className="text-muted small mb-3">
              Updates are saved permanently in the lead&apos;s history log.
            </p>

            <form onSubmit={handleAddUpdate} noValidate>
              <div className="mb-3">
                <label className="form-label small fw-medium">
                  Lead Status <span className="text-danger">*</span>
                </label>
                <select
                  className={`form-select form-select-sm ${
                    formErrors.status_id ? 'is-invalid' : ''
                  }`}
                  value={updateForm.status_id}
                  onChange={(e) => {
                    setUpdateForm((prev) => ({ ...prev, status_id: e.target.value }));
                    if (formErrors.status_id)
                      setFormErrors((p) => ({ ...p, status_id: '' }));
                  }}
                >
                  <option value="">Select status...</option>
                  {statuses.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                      {st.is_active === 0 ? ' (Inactive)' : ''}
                    </option>
                  ))}
                </select>
                {formErrors.status_id && (
                  <div className="invalid-feedback">{formErrors.status_id}</div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label small fw-medium">
                  Follow-up Note / Message <span className="text-danger">*</span>
                </label>
                <textarea
                  rows={4}
                  className={`form-control form-control-sm ${
                    formErrors.message ? 'is-invalid' : ''
                  }`}
                  placeholder="Enter summary of call, discussion, or next steps..."
                  value={updateForm.message}
                  onChange={(e) => {
                    setUpdateForm((prev) => ({ ...prev, message: e.target.value }));
                    if (formErrors.message) setFormErrors((p) => ({ ...p, message: '' }));
                  }}
                />
                {formErrors.message && (
                  <div className="invalid-feedback">{formErrors.message}</div>
                )}
              </div>

              <div className="mb-3">
                <label className="form-label small fw-medium">
                  Next Interaction Date <span className="text-muted">(Optional)</span>
                </label>
                <input
                  type="date"
                  className={`form-control form-control-sm ${
                    formErrors.next_interaction_date ? 'is-invalid' : ''
                  }`}
                  value={updateForm.next_interaction_date}
                  onChange={(e) => {
                    setUpdateForm((prev) => ({
                      ...prev,
                      next_interaction_date: e.target.value,
                    }));
                    if (formErrors.next_interaction_date)
                      setFormErrors((p) => ({ ...p, next_interaction_date: '' }));
                  }}
                />
                {formErrors.next_interaction_date && (
                  <div className="invalid-feedback">{formErrors.next_interaction_date}</div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-sm w-100"
                disabled={submittingUpdate}
              >
                {submittingUpdate && (
                  <span className="spinner-border spinner-border-sm me-2" />
                )}
                <i className="bi bi-send me-1" />
                Save Update
              </button>
            </form>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="lms-card p-4 h-100">
            <div className="d-flex align-items-center justify-content-between mb-3">
              <h6 className="fw-bold mb-0">
                <i className="bi bi-clock-history text-primary me-2" />
                Follow-up History
              </h6>
              <span className="badge bg-light text-dark border">
                {updates.length} {updates.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {updates.length === 0 ? (
              <EmptyState
                icon="bi-journal-text"
                title="No follow-up history yet"
                description="Use the form to log your first call or discussion note."
              />
            ) : (
              <div className="lms-timeline mt-3">
                {updates.map((entry) => (
                  <div className="lms-timeline-item" key={entry.id}>
                    <span className="lms-timeline-dot" />
                    <div className="border rounded-3 p-3 bg-light-subtle">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <StatusBadge
                            name={entry.status_name}
                            color={entry.status_color}
                          />
                          <span className="small fw-semibold text-dark">
                            {entry.updated_by_name}
                          </span>
                        </div>
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {formatDateTime(entry.created_at)}
                        </span>
                      </div>

                      <p className="mb-0 small text-dark" style={{ whiteSpace: 'pre-wrap' }}>
                        {entry.message}
                      </p>

                      {entry.next_interaction_date && (
                        <div className="mt-2 pt-2 border-top small text-primary">
                          <i className="bi bi-calendar-event me-1" />
                          Next follow-up:{' '}
                          <strong>{formatDate(entry.next_interaction_date)}</strong>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        show={showDelete}
        title="Delete Lead"
        message={`Are you sure you want to permanently delete "${lead.name}" and its entire follow-up history?`}
        confirmText="Delete Lead"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDelete(false)}
      />
    </div>
  );
}
