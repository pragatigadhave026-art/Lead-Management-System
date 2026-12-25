export function formatDateTime(value) {
  if (!value) return '—';
  const normalized = typeof value === 'string' ? value.replace(' ', 'T') : value;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(value) {
  if (!value) return '—';
  const parts = String(value).split('T')[0].split('-');
  if (parts.length !== 3) return String(value);
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function extractApiError(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.message) return data.message;
  if (error?.message === 'Network Error') {
    return 'Cannot reach the API server. Make sure the CodeIgniter backend is running.';
  }
  return fallback;
}

export function extractFieldErrors(error) {
  const errors = error?.response?.data?.errors;
  return errors && typeof errors === 'object' ? errors : {};
}

export function isTodayOrSoon(dateStr) {
  if (!dateStr) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const parts = String(dateStr).split('T')[0].split('-');
  if (parts.length !== 3) return false;
  const target = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  return diffDays >= 0 && diffDays <= 1;
}

export function triggerBlobDownload(blobData, filename) {
  const url = window.URL.createObjectURL(new Blob([blobData], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export const COMMON_COUNTRY_CODES = [
  { code: '+91', label: '+91 (India)' },
  { code: '+1', label: '+1 (US/Canada)' },
  { code: '+44', label: '+44 (UK)' },
  { code: '+61', label: '+61 (Australia)' },
  { code: '+971', label: '+971 (UAE)' },
  { code: '+65', label: '+65 (Singapore)' },
  { code: '+49', label: '+49 (Germany)' },
];

export const STATUS_COLORS = [
  { value: 'primary', label: 'Blue' },
  { value: 'info', label: 'Cyan' },
  { value: 'warning', label: 'Amber' },
  { value: 'purple', label: 'Purple' },
  { value: 'success', label: 'Green' },
  { value: 'danger', label: 'Red' },
  { value: 'secondary', label: 'Slate' },
  { value: 'dark', label: 'Dark' },
];
