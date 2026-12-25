import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError, extractFieldErrors } from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const next = {};
    if (!email.trim()) {
      next.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFieldErrors(extractFieldErrors(err));
      setApiError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setFieldErrors({});
    setApiError('');
  };

  return (
    <div className="lms-auth-page">
      <div className="card lms-auth-card">
        <div className="card-body p-4 p-sm-5">
          <div className="text-center mb-4">
            <div
              className="lms-brand-icon mx-auto mb-3"
              style={{ width: 52, height: 52, fontSize: '1.5rem' }}
            >
              <i className="bi bi-funnel-fill" />
            </div>
            <h4 className="fw-bold mb-1">LeadFlow</h4>
            <p className="text-muted small mb-0">
              Sign in to manage your leads and follow-ups
            </p>
          </div>

          <AlertMessage type="danger" message={apiError} onClose={() => setApiError('')} />

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label small fw-medium">Email address</label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-envelope text-muted" />
                </span>
                <input
                  type="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                  }}
                  autoComplete="email"
                />
                {fieldErrors.email && (
                  <div className="invalid-feedback">{fieldErrors.email}</div>
                )}
              </div>
            </div>

            <div className="mb-4">
              <label className="form-label small fw-medium">Password</label>
              <div className="input-group">
                <span className="input-group-text bg-light">
                  <i className="bi bi-lock text-muted" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`} />
                </button>
                {fieldErrors.password && (
                  <div className="invalid-feedback">{fieldErrors.password}</div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 py-2 fw-medium"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Signing in...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2" />
                  Sign In
                </>
              )}
            </button>
          </form>

          {/* Local testing credentials helper */}
          <div className="mt-4 pt-3 border-top">
            <div className="small text-muted text-center mb-2 fw-medium">
              Demo Accounts (Local Testing)
            </div>
            <div className="d-flex flex-column gap-2">
              <button
                type="button"
                className="btn btn-light btn-sm border text-start d-flex justify-content-between align-items-center"
                onClick={() => fillDemo('admin@example.com', 'Admin@123')}
              >
                <span className="small">
                  <strong>Admin:</strong> admin@example.com
                </span>
                <span className="badge bg-primary-subtle text-primary">Use</span>
              </button>
              <button
                type="button"
                className="btn btn-light btn-sm border text-start d-flex justify-content-between align-items-center"
                onClick={() => fillDemo('rahul@example.com', 'User@123')}
              >
                <span className="small">
                  <strong>User:</strong> rahul@example.com
                </span>
                <span className="badge bg-success-subtle text-success">Use</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
