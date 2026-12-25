export default function LoadingSpinner({ text = 'Loading...', fullPage = false }) {
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center text-muted ${
        fullPage ? 'vh-100' : 'py-5'
      }`}
    >
      <div className="spinner-border text-primary mb-2" role="status">
        <span className="visually-hidden">{text}</span>
      </div>
      <span className="small">{text}</span>
    </div>
  );
}
