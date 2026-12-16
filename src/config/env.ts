import { z } from "zod";

/**
 * Server-side environment, validated when Next.js loads next.config.ts, so
 * `next dev`, `next build` and `next start` fail fast on bad configuration.
 *
 * This module is imported by next.config.ts (plain Node), so it must not import
 * `server-only` or anything from the app. Never add secrets to NEXT_PUBLIC_*
 * variables: they are inlined into the browser bundle.
 */
export const serverEnvSchema = z.object({
  API_ORIGIN: z
    .url({
      protocol: /^https?$/,
      error: "API_ORIGIN must be an http(s) URL, e.g. http://localhost:8080",
    })
    .refine((value) => {
      // Zod 4 keeps running checks after one fails: leave values that are not
      // http(s) URLs to the URL check above, so each problem is reported once.
      if (!URL.canParse(value)) return true;
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") return true;
      return url.pathname === "/" && url.search === "" && url.hash === "";
    }, "API_ORIGIN must be an origin only (no path, query or hash), e.g. http://localhost:8080")
    .transform((value) => new URL(value).origin),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Parses the given environment and throws one readable error listing every problem. */
export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `Invalid environment configuration:\n${problems}\nCopy .env.example to .env.local and set the values.`,
    );
  }
  return result.data;
}
