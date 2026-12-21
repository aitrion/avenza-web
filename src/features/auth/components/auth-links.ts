import { sanitizeReturnPath } from "../routing";

/**
 * Builds the query string carried between auth pages: `?email=…&sent=1&from=…`.
 * The return path is sanitised again here so nothing unsafe is passed along.
 */
export function authPageQuery(params: {
  email?: string | undefined;
  identifier?: string | undefined;
  from?: string | null | undefined;
  sent?: boolean;
  reset?: boolean;
}): string {
  const search = new URLSearchParams();
  if (params.email) search.set("email", params.email);
  if (params.identifier) search.set("identifier", params.identifier);
  if (params.sent) search.set("sent", "1");
  if (params.reset) search.set("reset", "1");
  const from = sanitizeReturnPath(params.from);
  if (from) search.set("from", from);
  const query = search.toString();
  return query ? `?${query}` : "";
}
