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
