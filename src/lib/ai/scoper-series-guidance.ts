/** Worked examples for the Scoper: each list puts the affected outcome first, then comparison/instrument series. */
export const SCOPER_SERIES_EXAMPLES: ReadonlyArray<{
  question: string;
  outcome: string;
  seriesIds: readonly [string, ...string[]];
}> = [
  {
    question: "TCJA on nonresidential investment",
    outcome: "real private nonresidential fixed investment",
    seriesIds: ["PNFI", "GPDIC1"],
  },
  {
    question: "2018 steel tariffs on US manufacturing employment",
    outcome: "manufacturing employment",
    seriesIds: ["MANEMP", "IMPGS"],
  },
  {
    question: "tariffs on consumer prices",
    outcome: "consumer prices",
    seriesIds: ["CPIAUCSL", "IMPGS"],
  },
  {
    question: "the Fed's 2022 rate hikes on housing starts",
    outcome: "housing starts",
    seriesIds: ["HOUST", "FEDFUNDS"],
  },
  {
    question: "Fed rate hikes on inflation",
    outcome: "consumer prices",
    seriesIds: ["CPIAUCSL", "FEDFUNDS"],
  },
  {
    question: "upzoning on housing starts and rents",
    outcome: "housing starts",
    seriesIds: ["HOUST", "CUSR0000SEHA"],
  },
  {
    question: "minimum wage increase on unemployment",
    outcome: "unemployment rate",
    seriesIds: ["UNRATE", "PAYEMS"],
  },
  {
    question: "industrial policy on industrial production",
    outcome: "industrial production",
    seriesIds: ["INDPRO", "MANEMP"],
  },
];

export const SCOPER_SERIES_GUIDANCE = `- candidateSeriesIds: array of 2 to 3 official FRED series IDs, OUTCOME FIRST. The first ID is the primary outcome series: the variable the question says was affected (in "effect of X on Y", it measures Y). It is never the policy instrument X. Remaining IDs are comparison/donor series, and may include the instrument series as context. Examples (question → IDs): ${SCOPER_SERIES_EXAMPLES.map(
  (example) => `${example.question} → ${JSON.stringify(example.seriesIds)}`,
).join("; ")}.
- instrumentSeriesIds: array of 0 to 2 FRED series IDs that measure the policy instrument itself (e.g. ["FEDFUNDS"] for Fed rate hikes); empty when no series measures the instrument. Never list one of these first in candidateSeriesIds.`;
