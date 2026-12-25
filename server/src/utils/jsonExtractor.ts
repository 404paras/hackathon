import { AppError } from './AppError.js';

/**
 * Safely extracts and parses a JSON object from an LLM text response.
 * Strips optional markdown code fences or leading/trailing prose.
 */
export function extractJson<T>(rawContent: string): T {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    throw new AppError('AI returned an empty response.', 502, 'AI_EMPTY_RESPONSE');
  }

  // Strip ```json ... ``` fences if present
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as T;
  } catch {
    // Fallback: slice from first `{` to last `}`
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // Fall through to error
      }
    }
    throw new AppError('AI response could not be parsed as valid JSON.', 502, 'AI_INVALID_JSON');
  }
}
