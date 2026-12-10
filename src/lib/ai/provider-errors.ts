import { redactSecrets } from "@/lib/mcp/http";

export function errorText(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error ?? "");
}

export function isProviderAuthError(error: unknown): boolean {
  const raw = errorText(error);
  return /401|unauthorized|invalid.?api.?key|incorrect api key|authentication|expired.*(?:api )?key|api key.*(invalid|expired|revoked)|invalid_api_key|openai rejected/i.test(
    raw,
  );
}

export function isProviderRateLimitError(error: unknown): boolean {
  const raw = errorText(error);
  return /429|rate limit|too many requests/i.test(raw);
}

/**
 * User-facing copy for model-provider failures. Never leaks secrets.
 */
export function publicModelError(error: unknown): string {
  const raw = redactSecrets(errorText(error)).replace(/\s+/g, " ").trim();

  if (isProviderAuthError(error) || /OPENAI_API_KEY/i.test(raw)) {
    return "The language model could not be reached because the API credential is missing, expired, or invalid. PoliNote cannot run this turn until the owner replaces the key.";
  }
  if (isProviderRateLimitError(error)) {
    return "The language model is rate-limited right now. Wait a moment and try again.";
  }
  if (/model/i.test(raw) && /not found|does not exist|unsupported/i.test(raw)) {
    return "The configured language model is not available on this credential.";
  }
  if (/timeout|etimedout|aborted|abort/i.test(raw)) {
    return "The language model timed out before it finished. Try the question again.";
  }
  if (/not set|not configured|no llm credential/i.test(raw)) {
    return "The language model is not configured on this server, so this turn cannot run.";
  }
  const trimmed = raw.slice(0, 280);
  return trimmed || "The language model could not finish this turn.";
}
