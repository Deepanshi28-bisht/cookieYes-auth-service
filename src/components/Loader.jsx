import { useEffect, useState } from 'react';

// How long before we explain a slow load. The API runs on Render's free plan,
// which sleeps when idle and can take up to a minute to wake up.
const SLOW_AFTER_MS = 5000;

// A spinner centred in the space it's given, with a short label under it.
// fullPage: fills the whole window (used before the app shell exists).
export default function Loader({ label = 'Loading…', fullPage = false }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className={`loader ${fullPage ? 'loader-full' : ''}`} role="status" aria-live="polite">
      <span className="loader-spinner" aria-hidden="true" />
      <p className="loader-label">{label}</p>
      {isSlow && <p className="loader-hint">The server may be waking up. This can take up to a minute.</p>}
    </div>
  );
}
