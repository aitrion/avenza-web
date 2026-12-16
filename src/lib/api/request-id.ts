/**
 * Generates the X-Request-ID sent with every request. The backend echoes it in
 * logs, error bodies and audit entries, so support can trace a user's report.
 *
 * `crypto.randomUUID` only exists in secure contexts (HTTPS or localhost). A
 * tablet testing against http://<lan-ip>:3000 is not one, so fall back to
 * `getRandomValues`, which is available everywhere.
 */
export function createRequestId(): string {
  const { crypto } = globalThis;
  if (typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  // RFC 4122 version 4 and variant bits.
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
