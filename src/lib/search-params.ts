/** The first value of a Next.js search param (`?a=1&a=2` → "1"), or undefined. */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
