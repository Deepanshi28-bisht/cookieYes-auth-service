// Same cookie glyph as the live banner's revisit button (server/public/banner.js):
// a cookie with a bite, the chips cut out as holes (evenodd).
export default function CookieIcon() {
  return (
    <svg
      className="cky-revisit-icon"
      viewBox="0 0 24 24"
      width="26"
      height="26"
      aria-hidden="true"
      focusable="false"
      fill="currentColor"
      fillRule="evenodd"
    >
      <path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5Zm-3.5 5.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm6.5 6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm-7 1.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2Zm4-4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z" />
    </svg>
  );
}
