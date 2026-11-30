// Shared two-column shell (brand panel + form panel) used by every auth page.
export default function AuthLayout({ tagline, title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <div className="auth-side">
        <div className="logo">
          <span className="dot" />
          CookieYes
        </div>
        <h2>{tagline.heading}</h2>
        <p>{tagline.body}</p>
      </div>

      <div className="auth-form-wrap">
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
        {footer && <p className="auth-footer">{footer}</p>}
      </div>
    </div>
  );
}
