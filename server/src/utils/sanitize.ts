/**
 * Strips non-printable ASCII control characters (except newline & tab) from user-supplied text
 * before storing or forwarding to LLM prompts.
 */
export function stripControlChars(input: string): string {
  // eslint-disable-next-line no-control-regex
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
}
