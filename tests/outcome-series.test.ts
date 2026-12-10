import assert from "node:assert/strict";
import test from "node:test";

import {
  SCOPER_SERIES_EXAMPLES,
  SCOPER_SERIES_GUIDANCE,
} from "../src/lib/ai/scoper-series-guidance";
import { fredProvider } from "../src/lib/data/fred";
import { worldBankProvider } from "../src/lib/data/providers";
import {
  orderSeriesForScope,
  selectAndValidateLiveSeries,
  splitPolicyQuestion,
} from "../src/lib/data/selector";
import type { SeriesMetadata } from "../src/lib/data/types";

function fixtureMeta(
  id: string,
  title: string,
  popularity: number,
  frequencyShort: "m" | "q" = "m",
): SeriesMetadata {
  return {
    provider: "fred",
    id,
    title,
    units: "Fixture units",
    frequency: frequencyShort === "m" ? "Monthly" : "Quarterly",
    frequencyShort,
    seasonalAdjustment: "Seasonally Adjusted",
    seasonalAdjustmentShort: "SA",
    observationStart: "1947-01-01",
    observationEnd: "2026-10-01",
    lastUpdated: "2026-11-07",
    popularity,
    discontinued: false,
    copyrightedThirdParty: false,
    licenseAttribution: "Test fixture",
    sourceUrl: `https://fred.stlouisfed.org/series/${id}`,
  };
}

const CATALOG: Record<string, SeriesMetadata> = {
  PAYEMS: fixtureMeta("PAYEMS", "All Employees, Total Nonfarm", 90),
  UNRATE: fixtureMeta("UNRATE", "Unemployment Rate", 95),
  MANEMP: fixtureMeta("MANEMP", "All Employees, Manufacturing", 70),
  IMPGS: fixtureMeta("IMPGS", "Imports of Goods and Services", 60, "q"),
  FEDFUNDS: fixtureMeta("FEDFUNDS", "Federal Funds Effective Rate", 98),
  HOUST: fixtureMeta(
    "HOUST",
    "New Privately-Owned Housing Units Started: Total Units",
    75,
  ),
  CPIAUCSL: fixtureMeta(
    "CPIAUCSL",
    "Consumer Price Index for All Urban Consumers: All Items in U.S. City Average",
    95,
  ),
};

const STEEL = {
  question: "effect of the 2018 steel tariffs on US manufacturing employment",
  policyDate: "2018-03-23",
  scope: {
    instrument:
      "Section 232 tariffs of 25 percent on imported steel, effective 2018-03-23",
    target: "US manufacturing employment",
    question: "effect of the 2018 steel tariffs on US manufacturing employment",
  },
};

const FED = {
  question: "effect of the Fed's 2022 rate hikes on housing starts",
  policyDate: "2022-03-16",
  scope: {
    instrument: "FOMC federal funds rate target increases beginning 2022-03-16",
    target: "US housing starts",
    question: "effect of the Fed's 2022 rate hikes on housing starts",
  },
};

async function withStubbedProviders<T>(
  searchHits: string[],
  run: () => Promise<T>,
): Promise<T> {
  const original = {
    metadata: fredProvider.metadata,
    search: fredProvider.search,
    isConfigured: fredProvider.isConfigured,
    wbSearch: worldBankProvider.search,
  };
  fredProvider.metadata = async (id: string) => {
    const meta = CATALOG[id.toUpperCase()];
    if (!meta) throw new Error(`Fixture has no series ${id}`);
    return meta;
  };
  fredProvider.isConfigured = () => searchHits.length > 0;
  fredProvider.search = async () => searchHits.map((id) => CATALOG[id]!);
  worldBankProvider.search = async () => [];
  try {
    return await run();
  } finally {
    fredProvider.metadata = original.metadata;
    fredProvider.search = original.search;
    fredProvider.isConfigured = original.isConfigured;
    worldBankProvider.search = original.wbSearch;
  }
}

test("scoper examples list the affected outcome first, never the instrument", () => {
  const firstIds = SCOPER_SERIES_EXAMPLES.map((example) => example.seriesIds[0]);
  assert.ok(!firstIds.includes("FEDFUNDS"));
  assert.ok(
    SCOPER_SERIES_EXAMPLES.some(
      (example) => example.seriesIds[0] === "HOUST" && example.seriesIds[1] === "FEDFUNDS",
    ),
  );
  assert.ok(
    SCOPER_SERIES_EXAMPLES.some(
      (example) => example.seriesIds[0] === "MANEMP" && example.seriesIds[1] === "IMPGS",
    ),
  );
  assert.match(SCOPER_SERIES_GUIDANCE, /never the policy instrument/i);
  assert.match(SCOPER_SERIES_GUIDANCE, /instrumentSeriesIds/);
  assert.doesNotMatch(SCOPER_SERIES_GUIDANCE, /\["FEDFUNDS"\s*,/);
  assert.doesNotMatch(SCOPER_SERIES_GUIDANCE, /\["PAYEMS"\s*,\s*"UNRATE"\]/);
  assert.doesNotMatch(SCOPER_SERIES_GUIDANCE, /\["IMPGS"\s*,\s*"CPIAUCSL"\]/);

  for (const example of SCOPER_SERIES_EXAMPLES) {
    const guarded = orderSeriesForScope(
      example.seriesIds.map((id) => ({ id })),
      { question: `effect of ${example.question}` },
    );
    assert.equal(guarded.outcomeId, example.seriesIds[0], example.question);
  }
});

test("policy questions split into instrument and affected outcome", () => {
  assert.deepEqual(splitPolicyQuestion(STEEL.question), {
    instrumentPhrase: "the 2018 steel tariffs",
    outcomePhrase: "US manufacturing employment",
  });
  assert.deepEqual(splitPolicyQuestion(FED.question), {
    instrumentPhrase: "the Fed's 2022 rate hikes",
    outcomePhrase: "housing starts",
  });
});

test("outcome guard: steel tariffs question picks MANEMP over PAYEMS", () => {
  const guarded = orderSeriesForScope(
    ["PAYEMS", "UNRATE", "MANEMP", "IMPGS"].map((id) => ({
      id,
      title: CATALOG[id]!.title,
    })),
    STEEL.scope,
  );
  assert.equal(guarded.outcomeId, "MANEMP");
  assert.equal(guarded.ordered[0]!.id, "MANEMP");
});

test("outcome guard: Fed rate hikes question picks HOUST, never FEDFUNDS", () => {
  const guarded = orderSeriesForScope(
    ["FEDFUNDS", "CPIAUCSL", "HOUST"].map((id) => ({ id, title: CATALOG[id]!.title })),
    FED.scope,
  );
  assert.equal(guarded.outcomeId, "HOUST");
  assert.deepEqual(
    guarded.ordered.map((item) => item.id),
    ["HOUST", "CPIAUCSL", "FEDFUNDS"],
  );
  assert.ok(guarded.instrumentSeriesIds.includes("FEDFUNDS"));
});

test("outcome guard rejects an outcome equal to the scope's instrument series", () => {
  const declared = orderSeriesForScope(
    [{ id: "FEDFUNDS", title: CATALOG.FEDFUNDS!.title }],
    { target: "economic activity" },
    ["FEDFUNDS"],
  );
  assert.equal(declared.outcomeId, null);

  const withOutcome = orderSeriesForScope(
    [
      { id: "FEDFUNDS", title: CATALOG.FEDFUNDS!.title },
      { id: "CPIAUCSL", title: CATALOG.CPIAUCSL!.title },
    ],
    { target: "economic activity" },
    ["FEDFUNDS"],
  );
  assert.equal(withOutcome.outcomeId, "CPIAUCSL");
});

test("series selection: steel tariffs question estimates MANEMP even when the Scoper proposes PAYEMS first", async () => {
  const report = await withStubbedProviders(["MANEMP", "PAYEMS", "IMPGS"], () =>
    selectAndValidateLiveSeries({
      question: STEEL.question,
      policyDate: STEEL.policyDate,
      proposedSeriesIds: ["PAYEMS", "UNRATE"],
      maxSelected: 3,
      scope: STEEL.scope,
    }),
  );
  assert.equal(report.selected[0]!.metadata.id, "MANEMP");
  assert.equal(report.outcomeSelection?.outcomeId, "MANEMP");
});

test("series selection: steel tariffs question keeps MANEMP first over a more popular PAYEMS", async () => {
  const report = await withStubbedProviders(["PAYEMS", "UNRATE"], () =>
    selectAndValidateLiveSeries({
      question: STEEL.question,
      policyDate: STEEL.policyDate,
      proposedSeriesIds: ["MANEMP", "IMPGS"],
      maxSelected: 3,
      scope: STEEL.scope,
    }),
  );
  assert.deepEqual(
    report.selected.slice(0, 2).map((item) => item.metadata.id),
    ["MANEMP", "IMPGS"],
  );
  assert.equal(report.outcomeSelection?.outcomeId, "MANEMP");
});

test("series selection: Fed rate hikes question estimates HOUST even when the Scoper proposes FEDFUNDS first", async () => {
  const report = await withStubbedProviders(["HOUST", "FEDFUNDS"], () =>
    selectAndValidateLiveSeries({
      question: FED.question,
      policyDate: FED.policyDate,
      proposedSeriesIds: ["FEDFUNDS", "CPIAUCSL"],
      maxSelected: 3,
      scope: FED.scope,
    }),
  );
  assert.equal(report.selected[0]!.metadata.id, "HOUST");
  assert.equal(report.outcomeSelection?.outcomeId, "HOUST");
  assert.ok(report.outcomeSelection?.instrumentSeriesIds.includes("FEDFUNDS"));
  const fedFunds = report.selected.find((item) => item.metadata.id === "FEDFUNDS");
  assert.ok(fedFunds?.reasons.some((reason) => /policy instrument/i.test(reason)));
});

test("series selection: Fed rate hikes question with the corrected Scoper order keeps HOUST first", async () => {
  const report = await withStubbedProviders([], () =>
    selectAndValidateLiveSeries({
      question: FED.question,
      policyDate: FED.policyDate,
      proposedSeriesIds: ["HOUST", "FEDFUNDS"],
      instrumentSeriesIds: ["FEDFUNDS"],
      maxSelected: 3,
      scope: FED.scope,
    }),
  );
  assert.deepEqual(
    report.selected.map((item) => item.metadata.id),
    ["HOUST", "FEDFUNDS"],
  );
});

test("series selection: an instrument-only candidate set selects no outcome", async () => {
  const report = await withStubbedProviders([], () =>
    selectAndValidateLiveSeries({
      question: FED.question,
      policyDate: FED.policyDate,
      proposedSeriesIds: ["FEDFUNDS"],
      instrumentSeriesIds: ["FEDFUNDS"],
      maxSelected: 3,
      scope: FED.scope,
    }),
  );
  assert.equal(report.selected.length, 0);
  assert.equal(report.outcomeSelection?.outcomeId, null);
  assert.ok(
    report.rejected.some(
      (item) =>
        item.metadata.id === "FEDFUNDS" &&
        item.rejectionReasons.some((reason) => /policy instrument/i.test(reason)),
    ),
  );
});
