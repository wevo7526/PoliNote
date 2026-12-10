import Link from "next/link";

export function SiteFooter({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <footer className="site-footer-compact">
        <p>PoliNote · Pre-registered policy estimates</p>
      </footer>
    );
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <p className="site-footer-name">PoliNote</p>
          <p className="site-footer-tag">
            Pre-registered econometric estimates for policy questions.
          </p>
        </div>
        <nav className="site-footer-nav" aria-label="Footer">
          <Link href="/app/run">Workbench</Link>
          <Link href="/app/sandbox">Persona Sandbox</Link>
          <a href="https://polinote.vercel.app" rel="noreferrer">
            polinote.vercel.app
          </a>
        </nav>
      </div>
    </footer>
  );
}
