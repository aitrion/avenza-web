import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";

import { resetAuthBridge } from "@/lib/api";
import { previewFor } from "@/test/billing-fixtures";
import { jsonResponse, makeTestQueryClient } from "@/test/render";
import { SHOP_ID } from "@/test/shop-fixtures";

import { useBillPreview } from "./hooks";
import type { CreateBillBody } from "./schemas";

function body(quantity: number): CreateBillBody {
  return { items: [{ productId: "p1", quantity }], payment: { method: "cash", paidPaise: 0 } };
}

beforeEach(() => resetAuthBridge());

describe("useBillPreview", () => {
  it("debounces changes and aborts a request the draft has outgrown", async () => {
    const signals: AbortSignal[] = [];
    const sent: CreateBillBody[] = [];
    const fetchMock = vi.fn<typeof fetch>((_input, init) => {
      const sentBody = JSON.parse(String(init?.body)) as CreateBillBody;
      sent.push(sentBody);
      if (init?.signal) signals.push(init.signal);
      if (sentBody.items[0]?.quantity === 1) {
        // The first request hangs until it is aborted.
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        });
      }
      return Promise.resolve(jsonResponse({ data: previewFor(sentBody) }));
    });
    vi.stubGlobal("fetch", fetchMock);

    const queryClient = makeTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(
      ({ value }: { value: CreateBillBody }) => useBillPreview(SHOP_ID, value, true, 60),
      { wrapper, initialProps: { value: body(1) } },
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(result.current.isCurrent).toBe(false);

    // Two quick changes: only the last one is sent, and the hanging one is aborted.
    rerender({ value: body(2) });
    rerender({ value: body(3) });
    await waitFor(() => expect(result.current.isCurrent).toBe(true));
    expect(sent.map((item) => item.items[0]?.quantity)).toEqual([1, 3]);
    expect(signals[0]?.aborted).toBe(true);
    expect(result.current.data?.totals.grandTotalPaise).toBe(7500);
  });

  it("never sends the stale draft it held before it was enabled", async () => {
    const sent: CreateBillBody[] = [];
    const fetchMock = vi.fn<typeof fetch>((_input, init) => {
      const sentBody = JSON.parse(String(init?.body)) as CreateBillBody;
      sent.push(sentBody);
      return Promise.resolve(jsonResponse({ data: previewFor(sentBody) }));
    });
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = makeTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const empty: CreateBillBody = { items: [], payment: { method: "cash", paidPaise: 0 } };
    const { result, rerender } = renderHook(
      ({ value, enabled }: { value: CreateBillBody; enabled: boolean }) =>
        useBillPreview(SHOP_ID, value, enabled, 40),
      { wrapper, initialProps: { value: empty, enabled: false } },
    );
    // The first product is added: the preview is enabled in the same render.
    rerender({ value: body(1), enabled: true });
    await waitFor(() => expect(result.current.isCurrent).toBe(true));
    expect(sent.map((item) => item.items.length)).toEqual([1]);
  });

  it("asks for nothing while disabled", async () => {
    const fetchMock = vi.fn<typeof fetch>();
    vi.stubGlobal("fetch", fetchMock);
    const queryClient = makeTestQueryClient();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useBillPreview(SHOP_ID, body(1), false, 10), { wrapper });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
  });
});
