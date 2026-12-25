import { useEffect, useState } from 'react';
import { COMMON_COUNTRY_CODES } from '../utils/formatters';

function normalizeCountryCode(val) {
  let cleaned = String(val || '').replace(/[\s\-()]+/g, '');
  if (cleaned.startsWith('00')) cleaned = `+${cleaned.slice(2)}`;
  if (cleaned && !cleaned.startsWith('+') && /^\d+$/.test(cleaned)) {
    cleaned = `+${cleaned}`;
  }
  return cleaned;
}

export default function LeadForm({
  initialValues,
  statuses = [],
  serverErrors = {},
  submitting = false,
  submitLabel = 'Save Lead',
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState({
    name: initialValues?.name || '',
    country_code: initialValues?.country_code || '+91',
    phone: initialValues?.phone || '',
    status_id: initialValues?.status_id ? String(initialValues.status_id) : '',
  });
  const [clientErrors, setClientErrors] = useState({});

  useEffect(() => {
    setForm({
      name: initialValues?.name || '',
      country_code: initialValues?.country_code || '+91',
      phone: initialValues?.phone || '',
      status_id: initialValues?.status_id
        ? String(initialValues.status_id)
        : statuses[0]?.id
          ? String(statuses[0].id)
          : '',
    });
  }, [initialValues, statuses]);

  const errors = { ...serverErrors, ...clientErrors };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = () => {
    const next = {};
    const name = form.name.trim();
    const countryCode = normalizeCountryCode(form.country_code);
    const phone = String(form.phone || '').replace(/[\s\-()]+/g, '');

    if (!name) {
      next.name = 'Lead name is required.';
    } else if (name.length > 150) {
      next.name = 'Lead name must not exceed 150 characters.';
    }

    if (!countryCode) {
      next.country_code = 'Country code is required (e.g. +91).';
    } else if (!/^\+[1-9]\d{0,3}$/.test(countryCode)) {
      next.country_code = 'Use a valid format like +91, +1, or +44.';
    }

    if (!phone) {
      next.phone = 'Phone number is required.';
    } else if (!/^\d{6,15}$/.test(phone)) {
      next.phone = 'Phone number must contain 6 to 15 digits.';
    }

    if (!form.status_id) {
      next.status_id = 'Please select a status.';
    }

    setClientErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      name: form.name.trim(),
      country_code: normalizeCountryCode(form.country_code),
      phone: String(form.phone || '').replace(/[\s\-()]+/g, ''),
      status_id: Number(form.status_id),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="row g-3">
        <div className="col-12">
          <label className="form-label fw-medium small">
            Lead Name <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            className={`form-control ${errors.name ? 'is-invalid' : ''}`}
            placeholder="Enter full name"
            value={form.name}
            onChange={(e) => handleChange('name', e.target.value)}
            maxLength={150}
          />
          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
        </div>

        <div className="col-12 col-sm-4">
          <label className="form-label fw-medium small">
            Country Code <span className="text-danger">*</span>
          </label>
          <input
            type="text"
            list="lms-country-codes"
            className={`form-control ${errors.country_code ? 'is-invalid' : ''}`}
            placeholder="+91"
            value={form.country_code}
            onChange={(e) => handleChange('country_code', e.target.value)}
          />
          <datalist id="lms-country-codes">
            {COMMON_COUNTRY_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </datalist>
          {errors.country_code && (
            <div className="invalid-feedback">{errors.country_code}</div>
          )}
        </div>

        <div className="col-12 col-sm-8">
          <label className="form-label fw-medium small">
            Phone Number <span className="text-danger">*</span>
          </label>
          <input
            type="tel"
            className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
            placeholder="e.g. 9876543210"
            value={form.phone}
            onChange={(e) => handleChange('phone', e.target.value)}
          />
          {errors.phone ? (
            <div className="invalid-feedback">{errors.phone}</div>
          ) : (
            <div className="form-text small">
              Stored as text. Duplicates checked by country code + phone combination.
            </div>
          )}
        </div>

        <div className="col-12 col-sm-6">
          <label className="form-label fw-medium small">
            Status <span className="text-danger">*</span>
          </label>
          <select
            className={`form-select ${errors.status_id ? 'is-invalid' : ''}`}
            value={form.status_id}
            onChange={(e) => handleChange('status_id', e.target.value)}
          >
            <option value="">Select status...</option>
            {statuses.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name}
                {st.is_active === 0 ? ' (Inactive)' : ''}
              </option>
            ))}
          </select>
          {errors.status_id && <div className="invalid-feedback">{errors.status_id}</div>}
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
        {onCancel && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={submitting}
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting && <span className="spinner-border spinner-border-sm me-2" />}
          <i className="bi bi-check-lg me-1" />
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
