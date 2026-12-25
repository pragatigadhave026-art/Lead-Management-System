import { useState } from 'react';
import api from '../api/client';
import { extractApiError, triggerBlobDownload } from '../utils/formatters';
import AlertMessage from './AlertMessage';

export default function ImportModal({ show, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!show) return null;

  const handleClose = () => {
    if (uploading) return;
    setFile(null);
    setError('');
    setResult(null);
    onClose();
  };

  const handleDownloadSample = () => {
    const csv = [
      'name,country_code,phone,status',
      'Ananya Deshmukh,+91,9811223344,New',
      'Vikram Joshi,+91,9822334455,Interested',
      'Sarah Connor,+1,4155550199,Contacted',
    ].join('\n');
    triggerBlobDownload(csv, 'sample_leads_import.csv');
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    if (!file) {
      setError('Please select a CSV file to upload.');
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Only .csv files are supported.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await api.post('/leads/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data.data);
      if (res.data.data?.success_count > 0) {
        onImported?.();
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to import CSV file.'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="lms-modal-backdrop" role="dialog" aria-modal="true" onClick={handleClose}>
      <div
        className="lms-modal-dialog"
        style={{ maxWidth: 720 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="d-flex align-items-center justify-content-between px-4 py-3 border-bottom">
          <div>
            <h6 className="mb-0 fw-semibold">
              <i className="bi bi-file-earmark-arrow-up text-primary me-2" />
              Import Leads from CSV
            </h6>
            <div className="small text-muted">Admin only — validate &amp; bulk import leads</div>
          </div>
          <button
            type="button"
            className="btn-close"
            disabled={uploading}
            onClick={handleClose}
          />
        </div>

        <div className="px-4 py-3 overflow-auto">
          <AlertMessage type="danger" message={error} onClose={() => setError('')} />

          <div className="bg-light border rounded p-3 mb-3 small">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
              <div>
                <div className="fw-semibold text-dark mb-1">Required CSV Columns:</div>
                <code>name, country_code, phone, status</code>
                <div className="text-muted mt-1">
                  Duplicate phone numbers (country code + phone) and invalid rows will be skipped
                  with row-level details.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={handleDownloadSample}
              >
                <i className="bi bi-download me-1" />
                Sample CSV
              </button>
            </div>
          </div>

          <form onSubmit={handleUpload}>
            <div className="mb-3">
              <label className="form-label fw-medium small">Choose CSV file</label>
              <input
                type="file"
                accept=".csv,text/csv"
                className="form-control"
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setError('');
                  setResult(null);
                }}
              />
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={handleClose}
                disabled={uploading}
              >
                Close
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={uploading}>
                {uploading && <span className="spinner-border spinner-border-sm me-2" />}
                <i className="bi bi-upload me-1" />
                Upload &amp; Import
              </button>
            </div>
          </form>

          {result && (
            <div className="mt-4 pt-3 border-top">
              <h6 className="fw-semibold mb-3">Import Summary</h6>
              <div className="row g-2 mb-3">
                <div className="col-4">
                  <div className="border rounded p-2 text-center bg-light">
                    <div className="small text-muted">Total Rows</div>
                    <div className="fs-5 fw-bold">{result.total_rows}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="border rounded p-2 text-center bg-success-subtle text-success-emphasis">
                    <div className="small">Imported</div>
                    <div className="fs-5 fw-bold">{result.success_count}</div>
                  </div>
                </div>
                <div className="col-4">
                  <div className="border rounded p-2 text-center bg-danger-subtle text-danger-emphasis">
                    <div className="small">Failed</div>
                    <div className="fs-5 fw-bold">{result.failed_count}</div>
                  </div>
                </div>
              </div>

              {result.errors?.length > 0 && (
                <div>
                  <div className="small fw-semibold text-danger mb-2">
                    Row-level Error Details:
                  </div>
                  <div className="table-responsive border rounded" style={{ maxHeight: 240 }}>
                    <table className="table table-sm table-striped mb-0 small">
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Lead</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Errors</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.errors.map((rowErr, i) => (
                          <tr key={`${rowErr.row}-${i}`}>
                            <td className="fw-semibold">#{rowErr.row}</td>
                            <td>{rowErr.name || '—'}</td>
                            <td>
                              {rowErr.country_code} {rowErr.phone}
                            </td>
                            <td>{rowErr.status || '—'}</td>
                            <td className="text-danger">{rowErr.errors.join(' ')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
