export default function LoadingScreen({ inline = false, label = "Loading TenantEase" }) {
  if (inline) {
    return (
      <div className="loading-inline" role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" />
        <p>{label}…</p>
      </div>
    );
  }

  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loader-logo">T</div>
      <h2>TenantEase</h2>
      <div className="loader-bar" aria-hidden="true"><span /></div>
      <p>{label}…</p>
    </div>
  );
}
