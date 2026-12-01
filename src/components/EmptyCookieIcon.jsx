// Simple inline-SVG stand-in for the "no cookies in this category" illustration.
export default function EmptyCookieIcon() {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="44" fill="var(--color-border)" />
      <circle cx="33" cy="34" r="6" fill="#fff" />
      <circle cx="64" cy="30" r="4.5" fill="#fff" />
      <circle cx="68" cy="54" r="7" fill="#fff" />
      <circle cx="40" cy="64" r="4" fill="#fff" />
      <circle cx="30" cy="58" r="3" fill="#fff" />
    </svg>
  );
}
