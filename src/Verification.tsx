import './styles/Verification.css';

function Verification() {  
  return (
    <>
      <title>Newton Physics | Redirect</title>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css"
        integrity="sha512-QeR2VH+lsBE5LSAe1Q5EnTBbe7XTBubt8dG93Y7gidSgdMCr8nVqKcfKAMyN96SV8KDbZVTDXChatu5G2KQGzg=="
        crossOrigin="anonymous"
        referrerPolicy="no-referrer"
      />

      <main className="verification-page">
        <header className="site-brand" aria-label="Newton Physics">
          <i className="fa-solid fa-atom brand-mark" aria-hidden="true" />
          <span>Newton Physics</span>
        </header>

        <section
          className="verification-card"
          aria-labelledby="verification-title"
        >
          <div className="security-icon" aria-hidden="true">
            <i className="fa-solid fa-shield-halved" />
          </div>

          <p className="eyebrow">SECURE CONNECTION</p>
          <h1 id="verification-title">Verifying your browser</h1>
          <p className="verification-copy">
            Please wait while we make sure your connection is secure. This
            should only take a few seconds.
          </p>

          <div
            className="verification-status"
            role="status"
            aria-live="polite"
            aria-label="Waiting for the server to verify your browser"
          >
            <i className="fa-solid fa-circle-notch loading-spinner" aria-hidden="true" />
            <span>Waiting for the server...</span>
          </div>

          <div className="progress-track" aria-hidden="true">
            <span className="progress-bar" />
          </div>

          <p className="verification-footnote">
            This check is automatic. You’ll continue as soon as it’s complete.
          </p>
        </section>

        <footer className="page-footer">
          <span>Newton Physics</span>
          <span className="footer-separator" aria-hidden="true">
            ·
          </span>
          <span>Secure browser check</span>
        </footer>
      </main>
    </>
  )
}

export default Verification