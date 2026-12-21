"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";

import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "@/components/data/pagination";

/**
 * List state (page, page size, search and filters) kept in the URL, so a list can
 * be bookmarked, shared, refreshed and navigated with Back. The hook holds the
 * state itself and mirrors it to the URL with `router.replace`, so typing feels
 * instant and the URL never drives a second render loop.
 *
 *   const { params, setParams } = useListParams({ q: "", status: "all" }, {
 *     status: ["all", "active", "suspended"],
 *   });
 *
 * Changing anything other than `page` goes back to page 1. Default values are
 * left out of the URL.
 */

export type ListParams<F extends Record<string, string>> = F & { page: number; pageSize: number };

type Allowed<F> = { [K in keyof F]?: readonly string[] };

function parse<F extends Record<string, string>>(
  search: URLSearchParams,
  defaults: F,
  allowed: Allowed<F>,
): ListParams<F> {
  const page = Number(search.get("page"));
  const pageSize = Number(search.get("pageSize"));
  const filters = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof F & string)[]) {
    const value = search.get(key);
    if (value === null) continue;
    const options = allowed[key];
    if (!options || options.includes(value)) filters[key] = value as F[typeof key];
  }
  return {
    ...filters,
    page: Number.isInteger(page) && page > 0 ? page : 1,
    pageSize: (PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
      ? pageSize
      : DEFAULT_PAGE_SIZE,
  };
}

function serialise<F extends Record<string, string>>(params: ListParams<F>, defaults: F): string {
  const search = new URLSearchParams();
  for (const key of Object.keys(defaults)) {
    const value = params[key];
    if (typeof value === "string" && value !== "" && value !== defaults[key]) {
      search.set(key, value);
    }
  }
  if (params.page > 1) search.set("page", String(params.page));
  if (params.pageSize !== DEFAULT_PAGE_SIZE) search.set("pageSize", String(params.pageSize));
  return search.toString();
}

export function useListParams<F extends Record<string, string>>(
  defaults: F,
  allowed: Allowed<F> = {},
) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSearch = searchParams.toString();

  const [params, setState] = useState(() => parse(searchParams, defaults, allowed));
  /** The URL query last seen, and the one this hook last wrote. */
  const [observedSearch, setObservedSearch] = useState(urlSearch);
  const [writtenSearch, setWrittenSearch] = useState<string | null>(null);

  // The URL changed. If it isn't our own (still landing) write, Back/Forward or a
  // link changed it under us: adopt it. React's "adjust state while rendering"
  // pattern rather than an effect.
  if (urlSearch !== observedSearch) {
    setObservedSearch(urlSearch);
    if (urlSearch !== writtenSearch) setState(parse(searchParams, defaults, allowed));
  }

  const setParams = useCallback(
    (patch: Partial<ListParams<F>>) => {
      const resetsPage = !("page" in patch);
      const next: ListParams<F> = { ...params, ...patch, ...(resetsPage ? { page: 1 } : {}) };
      const search = serialise(next, defaults);
      setState(next);
      setWrittenSearch(search);
      router.replace(`${pathname}${search ? `?${search}` : ""}` as Route, { scroll: false });
    },
    // `defaults` is a literal at the call site; its contents never change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [params, router, pathname],
  );

  return { params, setParams };
}
