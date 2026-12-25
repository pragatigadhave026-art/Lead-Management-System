import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import { extractApiError, extractFieldErrors } from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import LeadForm from '../components/LeadForm';
import LoadingSpinner from '../components/LoadingSpinner';

export default function LeadFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [statuses, setStatuses] = useState([]);
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const statusRes = await api.get('/statuses');
        let availableStatuses = statusRes.data.data || [];

        if (isEdit) {
          const leadRes = await api.get(`/leads/${id}`);
          const leadData = leadRes.data.data;
          if (!cancelled) {
            setLead(leadData);
            // If lead's current status is inactive, include it so user can keep it
            if (
              leadData.status_id &&
              !availableStatuses.some((s) => s.id === leadData.status_id)
            ) {
              availableStatuses = [
                ...availableStatuses,
                {
                  id: leadData.status_id,
                  name: leadData.status_name,
                  color: leadData.status_color,
                  is_active: 0,
                },
              ];
            }
          }
        }

        if (!cancelled) {
          setStatuses(availableStatuses);
        }
      } catch (err) {
        if (!cancelled) {
          setError(extractApiError(err, 'Failed to load form data.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setError('');
    setServerErrors({});
    try {
      if (isEdit) {
        await api.put(`/leads/${id}`, payload);
        navigate(`/leads/${id}`, {
          state: { message: 'Lead updated successfully.' },
        });
      } else {
        const res = await api.post('/leads', payload);
        const createdId = res.data.data?.id;
        navigate(createdId ? `/leads/${createdId}` : '/leads', {
          state: { message: 'Lead created successfully.' },
        });
      }
    } catch (err) {
      setServerErrors(extractFieldErrors(err));
      setError(extractApiError(err, 'Please fix the validation errors and try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text={isEdit ? 'Loading lead...' : 'Preparing form...'} />;
  }

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="mb-3">
        <Link to={isEdit ? `/leads/${id}` : '/leads'} className="small text-decoration-none">
          <i className="bi bi-arrow-left me-1" />
          Back to {isEdit ? 'Lead Details' : 'Leads'}
        </Link>
      </div>

      <div className="lms-card p-4">
        <h4 className="fw-bold mb-1">{isEdit ? 'Edit Lead' : 'Add New Lead'}</h4>
        <p className="text-muted small mb-4">
          {isEdit
            ? 'Update the lead information below.'
            : 'Fill in the details to add a new lead to the system.'}
        </p>

        <AlertMessage type="danger" message={error} onClose={() => setError('')} />

        {(!isEdit || lead) && (
          <LeadForm
            initialValues={lead}
            statuses={statuses}
            serverErrors={serverErrors}
            submitting={submitting}
            submitLabel={isEdit ? 'Update Lead' : 'Create Lead'}
            onSubmit={handleSubmit}
            onCancel={() => navigate(isEdit ? `/leads/${id}` : '/leads')}
          />
        )}
      </div>
    </div>
  );
}
