import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  extractApiError,
  formatDate,
  formatDateTime,
  isTodayOrSoon,
} from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setDashboard(res.data.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return <LoadingSpinner text="Loading dashboard..." />;
  }

  const totalLeads = dashboard?.total_leads ?? 0;
  const statusCounts = dashboard?.status_counts ?? [];
  const upcomingFollowUps = dashboard?.upcoming_followups ?? [];
  const recentLeads = dashboard?.recent_leads ?? [];

  return (
    <div>
      {/* Header */}
      <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Welcome back, {user?.name?.split(' ')[0]}</h4>
          <p className="text-muted small mb-0">
            {isAdmin
              ? 'Overview of all leads and team follow-up activity.'
              : 'Overview of your assigned leads and upcoming follow-ups.'}
          </p>
        </div>
        <div className="d-flex gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={fetchDashboard}
          >
            <i className="bi bi-arrow-clockwise me-1" />
            Refresh
          </button>
          <Link to="/leads/new" className="btn btn-primary btn-sm">
            <i className="bi bi-plus-lg me-1" />
            Add Lead
          </Link>
        </div>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {/* Top KPI Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-sm-6 col-xl-3">
          <div className="lms-kpi-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small fw-medium">Total Leads</div>
                <div className="fs-2 fw-bold text-dark mt-1">{totalLeads}</div>
              </div>
              <div
                className="rounded-3 bg-primary-subtle text-primary d-flex align-items-center justify-content-center"
                style={{ width: 48, height: 48 }}
              >
                <i className="bi bi-people-fill fs-4" />
              </div>
            </div>
            <Link to="/leads" className="small text-decoration-none d-inline-block mt-2">
              View all leads <i className="bi bi-arrow-right ms-1" />
            </Link>
          </div>
        </div>

        <div className="col-12 col-sm-6 col-xl-3">
          <div className="lms-kpi-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between">
              <div>
                <div className="text-muted small fw-medium">Upcoming Follow-ups</div>
                <div className="fs-2 fw-bold text-dark mt-1">{upcomingFollowUps.length}</div>
              </div>
              <div
                className="rounded-3 bg-warning-subtle text-warning-emphasis d-flex align-items-center justify-content-center"
                style={{ width: 48, height: 48 }}
              >
                <i className="bi bi-calendar-event-fill fs-4" />
              </div>
            </div>
            <div className="small text-muted mt-2">Scheduled from today onwards</div>
          </div>
        </div>

        {statusCounts
          .filter((s) => ['Converted', 'Interested'].includes(s.name))
          .slice(0, 2)
          .map((st) => (
            <div className="col-12 col-sm-6 col-xl-3" key={st.id}>
              <div className="lms-kpi-card p-3 h-100">
                <div className="d-flex align-items-center justify-content-between">
                  <div>
                    <div className="text-muted small fw-medium">{st.name}</div>
                    <div className="fs-2 fw-bold text-dark mt-1">{st.count}</div>
                  </div>
                  <div
                    className={`rounded-3 badge-soft-${st.color} d-flex align-items-center justify-content-center`}
                    style={{ width: 48, height: 48 }}
                  >
                    <i
                      className={`bi ${
                        st.name === 'Converted' ? 'bi-check-circle-fill' : 'bi-star-fill'
                      } fs-4`}
                    />
                  </div>
                </div>
                <Link
                  to={`/leads?status_id=${st.id}`}
                  className="small text-decoration-none d-inline-block mt-2"
                >
                  Filter {st.name.toLowerCase()} <i className="bi bi-arrow-right ms-1" />
                </Link>
              </div>
            </div>
          ))}
      </div>

      {/* Status-wise Breakdown */}
      <div className="lms-card p-3 p-sm-4 mb-4">
        <div className="d-flex align-items-center justify-content-between mb-3">
          <h6 className="fw-semibold mb-0">Leads by Status</h6>
          <span className="small text-muted">Click a status to filter leads</span>
        </div>

        {statusCounts.length === 0 ? (
          <EmptyState icon="bi-tags" title="No statuses available" />
        ) : (
          <div className="row g-3">
            {statusCounts.map((st) => {
              const pct = totalLeads > 0 ? Math.round((st.count / totalLeads) * 100) : 0;
              return (
                <div className="col-6 col-md-4 col-xl-2" key={st.id}>
                  <Link
                    to={`/leads?status_id=${st.id}`}
                    className="text-decoration-none text-reset"
                  >
                    <div className="border rounded-3 p-3 h-100 bg-light-subtle hover-shadow">
                      <div className="mb-2">
                        <StatusBadge name={st.name} color={st.color} />
                      </div>
                      <div className="fs-4 fw-bold text-dark">{st.count}</div>
                      <div className="progress mt-2" style={{ height: 5 }}>
                        <div
                          className={`progress-bar bg-${
                            st.color === 'purple' ? 'purple' : st.color
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="text-muted mt-1" style={{ fontSize: '0.73rem' }}>
                        {pct}% of total
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Two Columns: Upcoming Follow-ups + Recently Added/Updated Leads */}
      <div className="row g-4">
        <div className="col-12 col-xl-6">
          <div className="lms-card h-100">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="fw-semibold mb-0">
                <i className="bi bi-calendar-check text-primary me-2" />
                Upcoming Follow-ups
              </h6>
              <span className="badge bg-light text-dark border">
                {upcomingFollowUps.length}
              </span>
            </div>

            {upcomingFollowUps.length === 0 ? (
              <EmptyState
                icon="bi-calendar2-x"
                title="No upcoming follow-ups"
                description="Add a follow-up update with a next interaction date on any lead to see it here."
              />
            ) : (
              <div className="list-group list-group-flush">
                {upcomingFollowUps.map((item) => {
                  const urgent = isTodayOrSoon(item.next_interaction_date);
                  return (
                    <Link
                      key={item.id}
                      to={`/leads/${item.lead_id}`}
                      className="list-group-item list-group-item-action px-4 py-3"
                    >
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <div className="min-w-0">
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <span className="fw-semibold text-dark">{item.lead_name}</span>
                            <StatusBadge name={item.status_name} color={item.status_color} />
                          </div>
                          <div className="small text-muted mt-1 text-truncate">
                            {item.message}
                          </div>
                          <div className="small text-secondary mt-1">
                            <i className="bi bi-telephone me-1" />
                            {item.country_code} {item.phone}
                            {isAdmin && (
                              <span className="ms-2">
                                <i className="bi bi-person me-1" />
                                {item.updated_by_name}
                              </span>
                            )}
                          </div>
                        </div>
                        <span
                          className={`badge flex-shrink-0 ${
                            urgent
                              ? 'bg-danger-subtle text-danger'
                              : 'bg-primary-subtle text-primary'
                          }`}
                        >
                          <i className="bi bi-calendar-event me-1" />
                          {formatDate(item.next_interaction_date)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-xl-6">
          <div className="lms-card h-100">
            <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
              <h6 className="fw-semibold mb-0">
                <i className="bi bi-clock-history text-primary me-2" />
                Recently Added / Updated Leads
              </h6>
              <Link to="/leads" className="small text-decoration-none">
                View all
              </Link>
            </div>

            {recentLeads.length === 0 ? (
              <EmptyState
                icon="bi-person-plus"
                title="No leads yet"
                description="Create your first lead to start tracking follow-ups."
                action={
                  <Link to="/leads/new" className="btn btn-primary btn-sm">
                    Add First Lead
                  </Link>
                }
              />
            ) : (
              <div className="table-responsive">
                <table className="table table-hover mb-0 small">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Status</th>
                      {isAdmin && <th>Creator</th>}
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td>
                          <Link
                            to={`/leads/${lead.id}`}
                            className="fw-semibold text-decoration-none text-dark d-block"
                          >
                            {lead.name}
                          </Link>
                          <span className="text-muted">
                            {lead.country_code} {lead.phone}
                          </span>
                        </td>
                        <td>
                          <StatusBadge name={lead.status_name} color={lead.status_color} />
                        </td>
                        {isAdmin && <td className="text-muted">{lead.creator_name}</td>}
                        <td className="text-muted text-nowrap">
                          {formatDateTime(lead.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
