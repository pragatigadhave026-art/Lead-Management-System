import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  extractApiError,
  formatDateTime,
  triggerBlobDownload,
} from '../utils/formatters';
import AlertMessage from '../components/AlertMessage';
import ConfirmModal from '../components/ConfirmModal';
import DataTable from '../components/DataTable';
import ImportModal from '../components/ImportModal';
import LeadFilters from '../components/LeadFilters';
import Pagination from '../components/Pagination';
import StatusBadge from '../components/StatusBadge';

export default function LeadsPage() {
  const { isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [leads, setLeads] = useState([]);
  const [meta, setMeta] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    total_pages: 1,
  });
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters
  const [searchInput, setSearchInput] = useState(() => searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(
    () => searchParams.get('search') || ''
  );
  const [statusId, setStatusId] = useState(() => searchParams.get('status_id') || '');
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
  const [perPage, setPerPage] = useState(() => Number(searchParams.get('per_page')) || 10);

  // Modals
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Sync URL query params
  useEffect(() => {
    const next = {};
    if (debouncedSearch) next.search = debouncedSearch;
    if (statusId) next.status_id = statusId;
    if (page > 1) next.page = String(page);
    if (perPage !== 10) next.per_page = String(perPage);
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, statusId, page, perPage, setSearchParams]);

  // Fetch statuses for filter dropdown
  useEffect(() => {
    api
      .get(isAdmin ? '/statuses?all=1' : '/statuses')
      .then((res) => setStatuses(res.data.data || []))
      .catch(() => {});
  }, [isAdmin]);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, per_page: perPage };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusId) params.status_id = statusId;

      const res = await api.get('/leads', { params });
      setLeads(res.data.data || []);
      setMeta(res.data.meta);
    } catch (err) {
      setError(extractApiError(err, 'Failed to fetch leads.'));
    } finally {
      setLoading(false);
    }
  }, [page, perPage, debouncedSearch, statusId]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusId('');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await api.delete(`/leads/${deleteTarget.id}`);
      setSuccess(`Lead "${deleteTarget.name}" deleted successfully.`);
      setDeleteTarget(null);
      fetchLeads();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete lead.'));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusId) params.status_id = statusId;

      const res = await api.get('/leads/export', {
        params,
        responseType: 'blob',
      });
      const dateStr = new Date().toISOString().slice(0, 10);
      triggerBlobDownload(res.data, `leads_export_${dateStr}.csv`);
      setSuccess('Leads exported to CSV successfully.');
    } catch (err) {
      setError(extractApiError(err, 'Failed to export leads.'));
    } finally {
      setExporting(false);
    }
  };

  const hasActiveFilters = Boolean(searchInput || statusId);

  const columns = [
    {
      key: 'id',
      label: 'ID',
      render: (row) => <span className="text-muted small fw-medium">#{row.id}</span>,
    },
    {
      key: 'name',
      label: 'Lead Name',
      render: (row) => (
        <Link
          to={`/leads/${row.id}`}
          className="fw-semibold text-decoration-none text-dark"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => (
        <span className="text-nowrap">
          <span className="text-muted me-1">{row.country_code}</span>
          <span className="fw-medium">{row.phone}</span>
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge name={row.status_name} color={row.status_color} />,
    },
    ...(isAdmin
      ? [
          {
            key: 'creator_name',
            label: 'Created By',
            render: (row) => <span className="small text-secondary">{row.creator_name}</span>,
          },
        ]
      : []),
    {
      key: 'updated_at',
      label: 'Updated At',
      render: (row) => (
        <span className="small text-muted text-nowrap">
          {formatDateTime(row.updated_at)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end',
      cellClassName: 'text-end text-nowrap',
      render: (row) => (
        <div className="btn-group btn-group-sm" role="group">
          <Link
            to={`/leads/${row.id}`}
            className="btn btn-outline-primary"
            title="View details & follow-ups"
          >
            <i className="bi bi-eye" />
          </Link>
          <Link
            to={`/leads/${row.id}/edit`}
            className="btn btn-outline-secondary"
            title="Edit lead"
          >
            <i className="bi bi-pencil" />
          </Link>
          <button
            type="button"
            className="btn btn-outline-danger"
            title="Delete lead"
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
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-1">Leads</h4>
          <p className="text-muted small mb-0">
            {isAdmin
              ? 'Manage all leads across your organization.'
              : 'View and manage the leads created by you.'}
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => setShowImport(true)}
              >
                <i className="bi bi-file-earmark-arrow-up me-1" />
                Import CSV
              </button>
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? (
                  <span className="spinner-border spinner-border-sm me-1" />
                ) : (
                  <i className="bi bi-file-earmark-arrow-down me-1" />
                )}
                Export CSV
              </button>
            </>
          )}
          <Link to="/leads/new" className="btn btn-primary btn-sm">
            <i className="bi bi-plus-lg me-1" />
            Add Lead
          </Link>
        </div>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {/* Filters Card */}
      <div className="lms-card p-3 mb-3">
        <LeadFilters
          search={searchInput}
          statusId={statusId}
          perPage={perPage}
          statuses={statuses}
          onSearchChange={setSearchInput}
          onStatusChange={(val) => {
            setStatusId(val);
            setPage(1);
          }}
          onPerPageChange={(val) => {
            setPerPage(val);
            setPage(1);
          }}
          onReset={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      {/* Leads Table Card */}
      <div className="lms-card overflow-hidden">
        <DataTable
          columns={columns}
          rows={leads}
          loading={loading}
          emptyIcon="bi-people"
          emptyTitle={hasActiveFilters ? 'No matching leads found' : 'No leads yet'}
          emptyDescription={
            hasActiveFilters
              ? 'Try adjusting or clearing your search and status filters.'
              : 'Get started by adding your first lead.'
          }
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={handleResetFilters}
              >
                Clear Filters
              </button>
            ) : (
              <Link to="/leads/new" className="btn btn-primary btn-sm">
                <i className="bi bi-plus-lg me-1" />
                Add Lead
              </Link>
            )
          }
        />
        {!loading && <Pagination meta={meta} onPageChange={setPage} />}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        show={Boolean(deleteTarget)}
        title="Delete Lead"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.name}" (${deleteTarget.country_code} ${deleteTarget.phone}) and all of its follow-up history?`
            : ''
        }
        confirmText="Delete Lead"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Admin CSV Import Modal */}
      {isAdmin && (
        <ImportModal
          show={showImport}
          onClose={() => setShowImport(false)}
          onImported={fetchLeads}
        />
      )}
    </div>
  );
}
