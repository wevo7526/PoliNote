import Link from "next/link";
import { PoliMark } from "@/components/mark/PoliMark";
import { SiteFooter } from "@/components/site/SiteFooter";

const AUDIENCES = [
  {
    title: "Economists",
    body: "Pre-register a scope, pull official series, and read estimates with method-honesty labels and a specification curve.",
  },
  {
    title: "Policy researchers",
    body: "Trace a claim from statute to identification to incidence, with forks and skeptic objections on the same map.",
  },
  {
    title: "Technologists & journalists",
    body: "See where numbers come from. Every cited figure is tied to a live series, an estimate, or a literature quote.",
  },
] as const;

const STEPS = [
  {
    title: "Lock a scope",
    body: "Instrument, target, window, and estimator are hashed before observations are fetched.",
  },
  {
    title: "Estimate on live data",
    body: "FRED, BEA, BLS, and World Bank series feed Event Studies, local projections, DiD, and synthetic control.",
  },
  {
    title: "Map the argument",
    body: "A 9-role crew writes the spine, attaches evidence, and refuses numbers that the auditor cannot trace.",
  },
] as const;

export function LandingHero() {
  return (
    <div className="landing">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <Link href="/" className="site-wordmark">
          <PoliMark className="h-8 w-8" />
          <span>PoliNote</span>
        </Link>
        <nav className="site-header-nav" aria-label="Primary">
          <Link href="/app/sandbox">Persona Sandbox</Link>
          <Link href="/app/run" className="btn-primary">
            Enter Workbench
          </Link>
        </nav>
      </header>

      <main id="main" className="landing-main">
        <section className="landing-hero">
          <p className="kicker">Policy workbench</p>
          <h1 className="landing-title">
            Pre-registered econometric estimates for policy questions.
          </h1>
          <p className="landing-lede">
            Ask a question. PoliNote locks a scope, pulls live official series,
            estimates effects with honest method labels, and maps the argument
            in front of you.
          </p>
          <div className="landing-cta">
            <Link href="/app/run" className="btn-primary btn-primary-lg">
              Enter Workbench
            </Link>
            <Link href="/app/sandbox" className="btn-secondary">
              Try the Persona Sandbox
            </Link>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="what-it-does">
          <h2 id="what-it-does" className="landing-section-title">
            What it does
          </h2>
          <div className="landing-grid">
            {STEPS.map((step, index) => (
              <article key={step.title} className="landing-card">
                <p className="kicker">0{index + 1}</p>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section" aria-labelledby="who-its-for">
          <h2 id="who-its-for" className="landing-section-title">
            Who it is for
          </h2>
          <div className="landing-grid">
            {AUDIENCES.map((item) => (
              <article key={item.title} className="landing-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
