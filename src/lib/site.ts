export const SITE_URL = "https://polinote.vercel.app";
export const SITE_NAME = "PoliNote";

export const SITE_TITLE = "PoliNote — Pre-registered econometric policy workbench";

export const SITE_DESCRIPTION =
  "Ask a policy question. PoliNote locks a pre-registered scope, pulls live official series, estimates effects with honest method labels, and maps the argument in front of you.";

export const OG_IMAGE_ALT =
  "PoliNote — a pre-registered econometric workbench for policy questions";

export const PAGE_META = {
  home: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  run: {
    title: "Workbench",
    description:
      "Lock a scope contract, pull live series, and watch the 9-role crew estimate effects and map the argument.",
  },
  sandbox: {
    title: "Persona Sandbox",
    description:
      "Historical economist lenses debate only the live series, computed estimates, and cited literature from this run.",
  },
  map: {
    title: "Argument Map",
    description:
      "Inspect the policy spine, digression branches, claim status, and evidence attached to this run.",
  },
  sources: {
    title: "Sources & Literature",
    description:
      "Live series provenance, SHA-256 snapshots, and OpenAlex literature with effect sizes labeled separately from counts and shares.",
  },
  scope: {
    title: "Scope Protocol",
    description:
      "Edit the instrument, target, identification strategy, and observation window for this run.",
  },
  draft: {
    title: "Report & Export",
    description:
      "Compile an audited policy report and export Word, PDF, CSV, or a runnable Jupyter notebook.",
  },
  project: {
    title: "Project",
    description:
      "Organize policy runs, notes, and compiled reports inside a single project workspace.",
  },
} as const;
