import {
  AI_DAY_MS,
  friendlyRateLimitMessage,
  getAiDailyRequestCap,
  getAiIpRateMax,
  getAiIpRateWindowMs,
} from "@/lib/ai-limit-config";
import { checkRateLimit } from "@/lib/rate-limit";

export {
  friendlyRateLimitMessage,
  getAiDailyRequestCap,
  getAiIpRateMax,
  getAiIpRateWindowMs,
};

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const vercel = request.headers.get("x-vercel-forwarded-for")?.trim();
  if (vercel) return vercel.split(",")[0]?.trim().slice(0, 64) || "unknown";
  return "unknown";
}

export function rateLimitJson(message: string): Response {
  return Response.json(
    {
      error: message,
      errorDetail: {
        code: "RATE_LIMITED",
        status: 429,
        service: "ai",
        message,
        retryable: true,
      },
    },
    {
      status: 429,
      headers: { "Retry-After": "60" },
    },
  );
}

/**
 * Per-IP sliding window plus a global daily cap, then the existing per-session
 * limit. Returns a 429 Response when any bucket is exhausted.
 */
export async function enforceOpenAiRouteLimits(
  request: Request,
  sessionKey: string,
  sessionMax: number,
  sessionWindowMs: number,
): Promise<Response | null> {
  const ip = clientIp(request);
  const ipDecision = await checkRateLimit(
    `ai-ip:${ip}`,
    getAiIpRateMax(),
    getAiIpRateWindowMs(),
  );
  if (!ipDecision.allowed) {
    return rateLimitJson(friendlyRateLimitMessage("ip", ipDecision));
  }

  const dailyDecision = await checkRateLimit(
    "ai-daily-global",
    getAiDailyRequestCap(),
    AI_DAY_MS,
  );
  if (!dailyDecision.allowed) {
    return rateLimitJson(friendlyRateLimitMessage("daily", dailyDecision));
  }

  const sessionDecision = await checkRateLimit(
    sessionKey,
    sessionMax,
    sessionWindowMs,
  );
  if (!sessionDecision.allowed) {
    return rateLimitJson(friendlyRateLimitMessage("session", sessionDecision));
  }

  return null;
}
