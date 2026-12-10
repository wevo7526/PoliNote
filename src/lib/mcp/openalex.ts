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
  /([+-]?(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?))\s*(percentage points?|basis points?|log points?|percent|%|pp\b)?/gi;

const TOKEN_WINDOW = 5;

const COUNT_NOUN_RE =
  /^(changes?|observations?|workers?|employees?|firms?|plants?|establishments?|households?|individuals?|respondents?|participants?|states?|cities?|counties|countries|studies|papers|articles|events?|episodes?|reforms?)$/i;

const LOCAL_EFFECT_RE =
  /\b(elasticit(?:y|ies)|pass-?through|coefficient|point estimate|\bbeta\b|\bβ\b|treatment effect|semi-elasticity|effect of|estimated (?:effect|impact|elasticity))\b/i;

const STATUTE_NUMBER = String.raw`\d+(?:[A-Za-z]|\([A-Za-z0-9]+\))*(?:[-–.]\d+(?:[A-Za-z]|\([A-Za-z0-9]+\))*)*`;
const STATUTE_CITATION_RE = new RegExp(
  [
    String.raw`(?:§+\s*|\b(?:sections?|sec\.|titles?|acts?|articles?|art\.|chapters?|ch\.|rules?)\s+|\bNo\.\s*)${STATUTE_NUMBER}(?:\s*(?:,|and|or|&)\s*${STATUTE_NUMBER})*`,
    String.raw`\b(?:Public\s+Laws?|Pub\.?\s*L\.?|P\.\s?L\.)\s*(?:No\.\s*)?\d+\s*[-–]\s*\d+`,
    String.raw`\b\d+\s+(?:U\.?\s?S\.?\s?C\.?\s?A?\.?|Stat\.|C\.?F\.?R\.?)(?:\s*§*\s*${STATUTE_NUMBER})?`,
  ].join("|"),
  "gi",
);

/** True when the number at `index` is part of a statute or law citation (Section 232, § 301, Public Law 115-97). */
function isStatuteCitationNumber(text: string, index: number): boolean {
  STATUTE_CITATION_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = STATUTE_CITATION_RE.exec(text)) !== null) {
    if (index >= match.index && index < match.index + match[0].length) return true;
    if (match[0].length === 0) STATUTE_CITATION_RE.lastIndex += 1;
  }
  return false;
}

export type ClassifiedLiteratureNumber = {
  value: number;
  kind: LiteratureNumericKind;
  raw: string;
};

function parseLiteratureNumber(raw: string): number {
  return Number.parseFloat(raw.replace(/,/g, ""));
}

function tokenizeSide(text: string, fromEnd: boolean, limit: number): string[] {
  const tokens = text
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/^[^A-Za-z0-9%nN=+-]+|[^A-Za-z0-9%]+$/g, ""))
    .filter(Boolean);
  return fromEnd ? tokens.slice(-limit) : tokens.slice(0, limit);
}

function classifyLiteratureNumber(
  sentence: string,
  value: number,
  unit: string | undefined,
  matchIndex: number,
  matchLength: number,
): LiteratureNumericKind | "skip" {
  if (isStatuteCitationNumber(sentence, matchIndex)) return "skip";

  const beforeTokens = tokenizeSide(sentence.slice(0, matchIndex), true, TOKEN_WINDOW);
  const afterTokens = tokenizeSide(
    sentence.slice(matchIndex + matchLength),
    false,
    TOKEN_WINDOW,
  );
  const beforeJoined = beforeTokens.join(" ");
  const afterJoined = afterTokens.join(" ");
  const localWindow = `${beforeJoined} ${afterJoined}`.trim();
  const firstAfter = afterTokens[0]?.toLowerCase();
  const secondAfter = afterTokens[1]?.toLowerCase();

  if (/\b(?:n|N)\s*=$/.test(beforeJoined) || /(?:^|\s)(?:n|N)=$/.test(beforeJoined)) {
    return "count";
  }
  if (/\bsample of$/i.test(beforeJoined)) {
    return "count";
  }
  if (afterTokens.some((token) => COUNT_NOUN_RE.test(token))) {
    return "count";
  }
  const matchedText = sentence.slice(matchIndex, matchIndex + matchLength);
  if (
    !unit &&
    Number.isInteger(value) &&
    value >= 1900 &&
    value <= 2100 &&
    !matchedText.includes(",")
  ) {
    return "skip";
  }
  if (
    (unit && /^(?:%|percent)$/i.test(unit) && firstAfter === "of") ||
    (firstAfter === "percent" && secondAfter === "of") ||
    (firstAfter === "%" && secondAfter === "of")
  ) {
    return "share";
  }
  if (LOCAL_EFFECT_RE.test(localWindow)) {
    return "effect_size";
  }
  if (unit && /percentage points?|pp\b|basis points?|log points?/i.test(unit)) {
    return "effect_size";
  }
  if (unit && /^(?:%|percent)$/i.test(unit)) {
    return "share";
  }
  return "skip";
}

/** Classify each number from a 3–5 token window around it, not the whole sentence. */
export function classifyNumbersInText(text: string): ClassifiedLiteratureNumber[] {
  if (!text) return [];
  const found: ClassifiedLiteratureNumber[] = [];
  NUMBER_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = NUMBER_RE.exec(text)) !== null) {
    const raw = match[1];
    if (!raw) continue;
    const value = parseLiteratureNumber(raw);
    if (!Number.isFinite(value)) continue;
    const kind = classifyLiteratureNumber(
      text,
      value,
      match[2],
      match.index,
      match[0].length,
    );
    if (kind === "skip") continue;
    found.push({ value, kind, raw });
  }
  return found;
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

  // Do not split after initials or legal abbreviations (U.S.C., Pub. L., Sec., No.), so citations stay with their numbers.
  const sentences = abstractText
    .split(/(?<=[.!?])(?<!\b[A-Z]\.)(?<!\b(?:Sec|Secs|No|Nos|Art|Ch|Pub|Stat|al|vs|Ref)\.)\s+/)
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
      const val = parseLiteratureNumber(raw);
      if (!Number.isFinite(val)) continue;
      const unit = match[2];
      const kind = classifyLiteratureNumber(
        sentence,
        val,
        unit,
        match.index,
        match[0].length,
      );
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
