import Link from "next/link";
import { SiteFooter } from "@/components/site/SiteFooter";

const STEPS = [
  {
    title: "Lock a scope",
    body: "Instrument, target, window, and estimator are hashed before any observations are fetched.",
  },
  {
    title: "Estimate on live data",
    body: "FRED, BEA, BLS, and World Bank series feed Event Studies, local projections, DiD, and synthetic control.",
  },
  {
    title: "Map the argument",
    body: "A 9-role crew writes the policy spine, attaches evidence, and refuses numbers the auditor cannot trace.",
  },
] as const;

const AUDIENCES = [
  {
    title: "Economists",
    body: "Pre-register a scope, pull official series, and read estimates with method-honesty labels and robustness checks.",
  },
  {
    title: "Policy researchers",
    body: "Trace a claim from statute to identification to incidence, with forks and skeptic objections on the same map.",
  },
  {
    title: "Technologists & journalists",
    body: "See where every number comes from: a live series, a computed estimate, or a quoted study.",
  },
] as const;

export function LandingHero() {
  return (
    <div className="landing relative flex min-h-screen flex-col overflow-hidden">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="landing-grain pointer-events-none absolute inset-0" />

      <main id="main" className="relative flex flex-1 flex-col">
        <section className="landing-hero flex min-h-[100svh] flex-col items-center justify-center px-6 py-16 text-center">
          <div className="hero-rings" aria-hidden>
            <span className="hero-rings-tumble">
              <span className="hero-ring-tilt hero-ring-a">
                <span className="hero-ring" />
              </span>
              <span className="hero-ring-tilt hero-ring-b">
                <span className="hero-ring" />
              </span>
              <span className="hero-ring-tilt hero-ring-c">
                <span className="hero-ring" />
              </span>
            </span>
          </div>

          <h1 className="mt-8 font-[family-name:var(--font-display)] text-[clamp(3.4rem,12vw,6.4rem)] leading-none tracking-[-0.04em] text-[var(--ink)]">
            PoliNote
          </h1>
          <p className="landing-tagline">
            Pre-registered econometric estimates for policy questions.
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--muted)] md:text-base">
            Ask a policy question. A 9-role crew locks the scope, pulls live
            official series, estimates the effect with honest method labels, and
            maps the argument in front of you.
          </p>

          <div className="landing-cta mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app/run"
              className="enter-btn inline-flex h-12 items-center justify-center px-9 text-[13px] font-semibold uppercase tracking-[0.22em] text-[var(--bg)]"
            >
              Enter Workbench
            </Link>
            <Link
              href="/app/sandbox"
              className="inline-flex h-12 items-center justify-center border border-[var(--copper)]/60 bg-[var(--paper)] px-7 text-[12px] font-semibold uppercase tracking-[0.18em] text-[var(--copper)] transition hover:bg-[var(--copper)]/15"
            >
              Persona Sandbox
            </Link>
          </div>

          <a href="#what-it-does" className="landing-scroll-cue">
            How it works ↓
          </a>
        </section>

        <section
          id="what-it-does"
          className="landing-section"
          aria-labelledby="what-it-does-title"
        >
          <p className="kicker">What it does</p>
          <h2 id="what-it-does-title" className="landing-section-title">
            From a question to an audited estimate
          </h2>
          <p className="landing-section-lede">
            Every run follows the same pre-registered path, so the estimate you
            read is the one that was specified before the data arrived.
          </p>
          <ol className="landing-grid">
            {STEPS.map((step, index) => (
              <li key={step.title} className="landing-card">
                <p className="landing-card-step">0{index + 1}</p>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-section" aria-labelledby="who-its-for-title">
          <p className="kicker">Who it&apos;s for</p>
          <h2 id="who-its-for-title" className="landing-section-title">
            Built for people who check the numbers
          </h2>
          <ul className="landing-grid">
            {AUDIENCES.map((item) => (
              <li key={item.title} className="landing-card">
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-section landing-closing" aria-labelledby="start-title">
          <h2 id="start-title" className="landing-section-title">
            Start with one policy question
          </h2>
          <p className="landing-section-lede">
            No account needed. Projects and runs stay in your browser session.
          </p>
          <div className="landing-cta mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app/run"
              className="enter-btn inline-flex h-12 items-center justify-center px-9 text-[13px] font-semibold uppercase tracking-[0.22em] text-[var(--bg)]"
            >
              Enter Workbench
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
