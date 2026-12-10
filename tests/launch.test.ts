import assert from "node:assert/strict";
import test from "node:test";

import {
  friendlyRateLimitMessage,
  getAiDailyRequestCap,
  getAiIpRateMax,
} from "../src/lib/ai-limit-config";
import {
  isProviderAuthError,
  publicModelError,
} from "../src/lib/ai/provider-errors";
import {
  classifyNumbersInText,
  extractEstimateFromAbstract,
  literatureHonestyLabel,
} from "../src/lib/mcp/openalex";

test("literature extractor: counts are not labeled as estimates", () => {
  const extracted = extractEstimateFromAbstract(
    {},
    "We study 138 state-level minimum-wage changes using administrative payroll data from 1979 to 2016.",
  );
  assert.equal(extracted.pointEstimate, undefined);
  assert.notEqual(extracted.numericKind, "effect_size");
  assert.equal(
    literatureHonestyLabel("Cengiz et al. (2019)", extracted).startsWith(
      "Literature estimate",
    ),
    false,
  );
});

test("literature extractor: compositional shares are not labeled as estimates", () => {
  const extracted = extractEstimateFromAbstract(
    {},
    "About 75 percent of workers in the sample are employed in the hospitality sector.",
  );
  assert.equal(extracted.pointEstimate, undefined);
  assert.equal(
    literatureHonestyLabel("Share paper (2020)", extracted).startsWith(
      "Literature citation",
    ),
    true,
  );
});

test("literature extractor: true effect sizes keep the estimate label", () => {
  const extracted = extractEstimateFromAbstract(
    {},
    "We estimate an employment elasticity of -0.12 (SE 0.04) with respect to the minimum wage.",
  );
  assert.equal(extracted.pointEstimate, -0.12);
  assert.equal(extracted.numericKind, "effect_size");
  assert.match(
    literatureHonestyLabel("Neumark (2022)", extracted),
    /^Literature estimate/,
  );
  assert.ok(extracted.quoteSpan?.includes("-0.12"));
});

test("literature extractor: percentage-point treatment effects are estimates", () => {
  const extracted = extractEstimateFromAbstract(
    {},
    "The reform reduces teen employment by 1.5 percentage points relative to the control group.",
  );
  assert.equal(extracted.pointEstimate, 1.5);
  assert.equal(extracted.numericKind, "effect_size");
});

test("literature extractor: 138 minimum-wage changes stay a count next to effect language", () => {
  const abstract =
    "We estimate the employment effect of the policy using 138 prominent state-level minimum wage changes over 1979–2016.";
  const numbers = classifyNumbersInText(abstract);
  const changeCount = numbers.find((item) => item.value === 138);
  assert.deepEqual(changeCount, { value: 138, kind: "count", raw: "138" });
  const extracted = extractEstimateFromAbstract({}, abstract);
  assert.equal(extracted.pointEstimate, undefined);
  assert.notEqual(extracted.numericKind, "effect_size");
  assert.equal(
    literatureHonestyLabel("Cengiz et al. (2019)", extracted).startsWith(
      "Literature estimate",
    ),
    false,
  );
});

test("literature extractor: 75 percent of a wage increase is a share, not an estimate", () => {
  const abstract =
    "The estimated effect of the policy is that 75 percent of the minimum wage increase was paid by consumers through higher prices.";
  const numbers = classifyNumbersInText(abstract);
  const share = numbers.find((item) => item.value === 75);
  assert.equal(share?.kind, "share");
  assert.equal(share?.value, 75);
  const extracted = extractEstimateFromAbstract({}, abstract);
  assert.equal(extracted.pointEstimate, undefined);
  assert.notEqual(extracted.numericKind, "effect_size");
});

test("literature extractor: Section 232 is a statute number, not an estimate", () => {
  const abstract =
    "We estimate the effect of the 2018 Section 232 steel tariffs on downstream manufacturing employment.";
  assert.deepEqual(classifyNumbersInText(abstract), []);
  const extracted = extractEstimateFromAbstract({}, abstract);
  assert.equal(extracted.pointEstimate, undefined);
  assert.notEqual(extracted.numericKind, "effect_size");
  assert.equal(
    literatureHonestyLabel("Steel tariffs paper (2020)", extracted).startsWith(
      "Literature estimate",
    ),
    false,
  );
});

test("literature extractor: statute and law citations are skipped, real estimates are kept", () => {
  for (const abstract of [
    "We study the effect of Public Law 115-97 on business investment.",
    "We study the effect of Pub. L. No. 115-97 on business investment.",
    "Tariffs imposed under Sec. 232 have an estimated effect on prices.",
    "The effect of § 301 tariffs under 19 U.S.C. 2411 and Sections 201 and 232 was examined.",
    "The effect of Title 42 and Article 3 under Chapter 11 and Rule 10b-5 is discussed.",
  ]) {
    assert.equal(
      extractEstimateFromAbstract({}, abstract).pointEstimate,
      undefined,
      abstract,
    );
  }
  const withEstimate = extractEstimateFromAbstract(
    {},
    "Following the Section 232 tariffs, we estimate an employment elasticity of -0.08.",
  );
  assert.equal(withEstimate.pointEstimate, -0.08);
  assert.equal(withEstimate.numericKind, "effect_size");
});

test("literature extractor: 3,000 firms is a count and 0.4 is the coefficient", () => {
  const abstract = "Using data on 3,000 firms, we find a coefficient of 0.4";
  const numbers = classifyNumbersInText(abstract);
  assert.deepEqual(
    numbers.map((item) => ({ value: item.value, kind: item.kind })),
    [
      { value: 3000, kind: "count" },
      { value: 0.4, kind: "effect_size" },
    ],
  );
  const extracted = extractEstimateFromAbstract({}, abstract);
  assert.equal(extracted.pointEstimate, 0.4);
  assert.equal(extracted.numericKind, "effect_size");
  assert.ok(extracted.quoteSpan?.includes("0.4"));
});

test("public model error: expired or invalid API keys are user-facing", () => {
  const message = publicModelError(
    new Error("401 Incorrect API key provided: sk-expired"),
  );
  assert.match(message, /credential is missing, expired, or invalid/i);
  assert.doesNotMatch(message, /sk-/);
  assert.equal(isProviderAuthError(new Error("Unauthorized")), true);
});

test("AI daily cap and per-IP defaults are safe positive integers", () => {
  const prevCap = process.env.AI_DAILY_REQUEST_CAP;
  const prevIp = process.env.AI_IP_RATE_MAX;
  delete process.env.AI_DAILY_REQUEST_CAP;
  delete process.env.AI_IP_RATE_MAX;
  assert.equal(getAiDailyRequestCap(), 250);
  assert.equal(getAiIpRateMax(), 10);
  process.env.AI_DAILY_REQUEST_CAP = "40";
  assert.equal(getAiDailyRequestCap(), 40);
  const msg = friendlyRateLimitMessage("daily", {
    resetInMs: 3_600_000,
  });
  assert.match(msg, /public AI usage cap/i);
  if (prevCap === undefined) delete process.env.AI_DAILY_REQUEST_CAP;
  else process.env.AI_DAILY_REQUEST_CAP = prevCap;
  if (prevIp === undefined) delete process.env.AI_IP_RATE_MAX;
  else process.env.AI_IP_RATE_MAX = prevIp;
});
