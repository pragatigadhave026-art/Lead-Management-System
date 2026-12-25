const ALLOWED_COLORS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'dark', 'purple'];

export default function StatusBadge({ name, color = 'secondary' }) {
  const safeColor = ALLOWED_COLORS.includes(color) ? color : 'secondary';
  return (
    <span className={`badge rounded-pill badge-soft-${safeColor} px-2 py-1 fw-medium`}>
      {name || 'Unknown'}
    </span>
  );
}
