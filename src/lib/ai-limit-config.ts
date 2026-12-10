export const DEFAULT_AI_IP_MAX = 10;
export const DEFAULT_AI_IP_WINDOW_MS = 10 * 60 * 1000;
export const DEFAULT_AI_DAILY_CAP = 250;
export const AI_DAY_MS = 24 * 60 * 60 * 1000;

function readPositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

export function getAiDailyRequestCap(): number {
  return readPositiveInt(process.env.AI_DAILY_REQUEST_CAP, DEFAULT_AI_DAILY_CAP);
}

export function getAiIpRateMax(): number {
  return readPositiveInt(process.env.AI_IP_RATE_MAX, DEFAULT_AI_IP_MAX);
}

export function getAiIpRateWindowMs(): number {
  return readPositiveInt(process.env.AI_IP_RATE_WINDOW_MS, DEFAULT_AI_IP_WINDOW_MS);
}

export function friendlyRateLimitMessage(
  kind: "ip" | "daily" | "session",
  decision: { resetInMs: number },
): string {
  const waitSec = Math.max(1, Math.ceil(decision.resetInMs / 1000));
  const waitMin = Math.max(1, Math.ceil(waitSec / 60));
  switch (kind) {
    case "ip":
      return `Too many AI requests from this network. Please wait about ${waitMin} minute${waitMin === 1 ? "" : "s"} and try again.`;
    case "daily":
      return "PoliNote has reached today's public AI usage cap. Please wait until tomorrow and try again.";
    case "session":
      return `Too many AI requests in a short span. Please wait ${waitSec} second${waitSec === 1 ? "" : "s"} and try again.`;
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}
