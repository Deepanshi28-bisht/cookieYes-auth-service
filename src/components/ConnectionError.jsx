// Full-page "can't reach the server" message with a Retry button. Used when
// the session check fails for a reason other than "not logged in".
export default function ConnectionError({ onRetry }) {
  return (
    <div className="loader loader-full" role="alert">
      <p className="loader-label">We couldn't reach the server.</p>
      <p className="loader-hint">
        It may be waking up, or your connection may be down. You're still logged in.
      </p>
      <button className="btn-blue" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
