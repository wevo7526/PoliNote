import { fetchLiveJsonWithSnapshot } from "@/lib/data/cache";
import { DataUnavailableError } from "@/lib/data/types";
import { resultHash, spanId } from "@/lib/mcp/hash";
import type { EvidenceSpan } from "@/schemas/span";
import type { ToolResult } from "@/tools/registry";

type OpenAlexWork = {
  id?: string;
  display_name?: string;
  publication_year?: number;
  doi?: string;
  cited_by_count?: number;
  abstract_inverted_index?: Record<string, number[]>;
  primary_location?: {
    landing_page_url?: string;
    source?: { display_name?: string };
  };
};

export type LiteratureNumericKind = "effect_size" | "count" | "share";

export type ExtractedLiteratureEstimate = {
  workId: string;
  title: string;
  year?: number;
  doi?: string;
  url?: string;
  source?: string;
  /** True effect-size estimate only. Counts and shares are never stored here. */
  pointEstimate?: number;
  standardError?: number;
  unitsOrMetric?: string;
  method?: string;
  sampleWindow?: string;
  quoteSpan?: string;
  /** How the extracted number should be labeled in the literature panel. */
  numericKind?: LiteratureNumericKind;
  honestyLabel: string;
};

/**
 * Reconstructs plain-text abstract from OpenAlex's abstract_inverted_index.
 */
export function reconstructAbstract(
  inverted?: Record<string, number[]>,
): string {
  if (!inverted || typeof inverted !== "object") return "";
  const wordsByPos: string[] = [];
  for (const [word, positions] of Object.entries(inverted)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (typeof pos === "number" && pos >= 0 && pos < 5000) {
        wordsByPos[pos] = word;
      }
    }
  }
  return wordsByPos.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

const NUMBER_RE =
  /([+-]?\d+(?:\.\d+)?)\s*(%|percent|percentage points?|pp\b|basis points?|log points?)?/gi;

const COUNT_UNIT_RE =
  /\b(changes?|observations?|workers?|employees?|firms?|plants?|establishments?|households?|individuals?|respondents?|participants?|states?|cities?|counties|countries|studies|papers|articles|estimates|events?|episodes?|reforms?)\b/i;

const SHARE_RE =
  /\b(share|proportion|fraction|composition|% of|percent of|percentage of|account(?:s|ed)? for|compris(?:e|es|ed))\b/i;

const EFFECT_CUE_RE =
  /\b(elasticit(?:y|ies)|pass-?through|coefficient|point estimate|\bbeta\b|\bβ\b|(?:increas|decreas|reduc|rais|lower)(?:e|es|ed|ing)\b.{0,60}\bby\b|effect of|estimated (?:effect|impact|elasticity)|treatment effect|semi-elasticity)\b/i;

function classifyLiteratureNumber(
  sentence: string,
  value: number,
  unit: string | undefined,
  matchIndex: number,
): LiteratureNumericKind | "skip" {
  if (value >= 1900 && value <= 2100 && !unit) return "skip";

  const before = sentence.slice(Math.max(0, matchIndex - 28), matchIndex);
  const after = sentence.slice(matchIndex, matchIndex + 48);

  if (/\b(?:n|N)\s*=\s*$/.test(before) || /\bsample of\s*$/i.test(before)) {
    return "count";
  }
  if (COUNT_UNIT_RE.test(after) && !EFFECT_CUE_RE.test(sentence)) {
    return "count";
  }
  if (SHARE_RE.test(sentence) && !EFFECT_CUE_RE.test(sentence)) {
    return "share";
  }
  if (EFFECT_CUE_RE.test(sentence)) return "effect_size";
  if (unit && /percentage points?|pp\b|basis points?|log points?/i.test(unit)) {
    return "effect_size";
  }
  // Bare percents without effect language are usually shares, not elasticities.
  if (unit && /%|percent/i.test(unit) && !EFFECT_CUE_RE.test(sentence)) {
    return "share";
  }
  return "skip";
}

/**
 * Deterministic extractor for empirical estimates reported inside a paper abstract.
 * Only populates `pointEstimate` for true effect sizes (elasticities, pp effects,
 * coefficients). Counts and compositional shares are left unlabeled as estimates.
 */
export function extractEstimateFromAbstract(
  _work: OpenAlexWork,
  abstractText: string,
): Omit<ExtractedLiteratureEstimate, "workId" | "title" | "year" | "doi" | "url" | "source" | "honestyLabel"> {
  if (!abstractText) return {};

  const sentences = abstractText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  let method: string | undefined;
  if (/difference-in-differences|diff-in-diff|\bDiD\b/i.test(abstractText)) {
    method = "Difference-in-Differences";
  } else if (/synthetic control/i.test(abstractText)) {
    method = "Synthetic Control";
  } else if (/regression discontinuity|\bRDD\b/i.test(abstractText)) {
    method = "Regression Discontinuity";
  } else if (/instrumental variable|\b2SLS\b|\bIV\b/i.test(abstractText)) {
    method = "Instrumental Variables (2SLS)";
  } else if (/event study/i.test(abstractText)) {
    method = "Event Study";
  } else if (/local projection|\bVAR\b|\bSVAR\b/i.test(abstractText)) {
    method = "Local Projections / SVAR";
  } else if (/panel|fixed effects/i.test(abstractText)) {
    method = "Panel Fixed Effects";
  }

  const windowMatch = abstractText.match(/\b(19\d{2}|20\d{2})\s*(?:to|–|-|—)\s*(19\d{2}|20\d{2})\b/);
  const sampleWindow = windowMatch ? `${windowMatch[1]}–${windowMatch[2]}` : undefined;
  const base = { method, sampleWindow };

  for (const sentence of sentences) {
    NUMBER_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = NUMBER_RE.exec(sentence)) !== null) {
      const raw = match[1];
      if (!raw) continue;
      const val = Number.parseFloat(raw);
      if (!Number.isFinite(val)) continue;
      const unit = match[2];
      const kind = classifyLiteratureNumber(sentence, val, unit, match.index);
      if (kind !== "effect_size") continue;

      const seMatch = sentence.match(
        /(?:standard error|SE|s\.e\.)\s*(?:of|=|:)?\s*([0-9]+(?:\.[0-9]+)?)/i,
      );
      const se = seMatch?.[1] ? Number.parseFloat(seMatch[1]) : undefined;

      return {
        ...base,
        pointEstimate: val,
        standardError: Number.isFinite(se) ? se : undefined,
        unitsOrMetric: unit || "reported effect",
        quoteSpan: sentence.slice(0, 320),
        numericKind: "effect_size",
      };
    }
  }

  return base;
}

export function literatureHonestyLabel(
  citeRef: string,
  extracted: Pick<ExtractedLiteratureEstimate, "pointEstimate" | "numericKind">,
): string {
  if (
    extracted.pointEstimate !== undefined &&
    extracted.numericKind === "effect_size"
  ) {
    return `Literature estimate (${citeRef})`;
  }
  return `Literature citation (${citeRef})`;
}

const OPENALEX_STOP_WORDS = new Set([
  "did",
  "does",
  "what",
  "are",
  "the",
  "how",
  "was",
  "were",
  "will",
  "would",
  "could",
  "should",
  "from",
  "with",
  "into",
  "under",
  "near",
  "term",
  "effects",
  "effect",
  "increase",
  "decrease",
  "affect",
  "evaluate",
  "assess",
  "empirical",
  "economics",
  "identification",
  "elasticity",
  "statute",
  "regulation",
]);

function cleanOpenAlexQuery(raw: string): string[] {
  const words = raw
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !OPENALEX_STOP_WORDS.has(w.toLowerCase()));
  const unique = words.filter(
    (w, i) => words.findIndex((x) => x.toLowerCase() === w.toLowerCase()) === i,
  );
  const primary = unique.slice(0, 5).join(" ") || raw.trim().slice(0, 48);
  const fallback = unique.slice(0, 3).join(" ");
  return fallback && fallback !== primary ? [primary, fallback] : [primary];
}

export async function searchLiterature(
  args: Record<string, unknown>,
): Promise<
  ToolResult<{
    works: ExtractedLiteratureEstimate[];
    span: EvidenceSpan;
  }>
> {
  const query = typeof args.query === "string" ? args.query.trim() : "";
  if (!query) return { ok: false, error: "query required" };

  const candidateQueries = cleanOpenAlexQuery(query);

  try {
    let results: OpenAlexWork[] = [];
    let lastSnapshotSha = "";

    for (const q of candidateQueries) {
      const url = new URL("https://api.openalex.org/works");
      url.searchParams.set("search", q);
      url.searchParams.set("per_page", "6");
      url.searchParams.set("filter", "type:article,language:en");

      const { data, snapshot } = await fetchLiveJsonWithSnapshot<{
        results?: OpenAlexWork[];
      }>({
        provider: "worldbank",
        seriesId: `openalex_${q.slice(0, 20)}`,
        url: url.toString(),
        init: {
          headers: {
            "User-Agent": "PoliNote/2.0 (mailto:research@polinote.org)",
          },
        },
      });
      lastSnapshotSha = snapshot.sha256;
      if (data.results && data.results.length > 0) {
        results = data.results;
        break;
      }
    }

    const works: ExtractedLiteratureEstimate[] = results
      .slice(0, 6)
      .map((work) => {
        const title = work.display_name?.trim() || "Untitled work";
        const year = work.publication_year;
        const doi = work.doi;
        const workUrl = work.primary_location?.landing_page_url || doi || work.id;
        const source = work.primary_location?.source?.display_name;
        const abstractText = reconstructAbstract(work.abstract_inverted_index);
        const extracted = extractEstimateFromAbstract(work, abstractText);
        const citeRef = `${title.slice(0, 48)}${year ? ` (${year})` : ""}${doi ? ` · ${doi}` : ""}`;

        return {
          workId: work.id ?? title,
          title,
          year,
          doi,
          url: workUrl,
          source,
          ...extracted,
          honestyLabel: literatureHonestyLabel(citeRef, extracted),
        };
      });

    if (works.length === 0) {
      return {
        ok: false,
        error: `Data unavailable: OpenAlex — no peer-reviewed works matched "${candidateQueries[0]}"`,
      };
    }

    const hash = lastSnapshotSha.slice(0, 16) || resultHash(works.map((w) => w.title));
    const first = works[0]!;
    const span: EvidenceSpan = {
      id: spanId("literature", "search", hash),
      server: "literature",
      tool: "lit.search",
      citation: `OpenAlex: ${first.title}${first.year ? ` (${first.year})` : ""}${first.doi ? ` [${first.doi}]` : ""}`,
      url: first.url,
      resultHash: lastSnapshotSha || hash,
    };
    return { ok: true, data: { works, span }, spanId: span.id };
  } catch (error) {
    const msg =
      error instanceof DataUnavailableError
        ? error.message
        : error instanceof Error
          ? `Data unavailable: OpenAlex — ${error.message}`
          : "Data unavailable: OpenAlex — request failed";
    return { ok: false, error: msg };
  }
}
