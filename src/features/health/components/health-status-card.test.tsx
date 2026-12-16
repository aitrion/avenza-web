import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { jsonResponse, renderWithQueryClient } from "@/test/render";

import { formatUptime, HealthStatusCard } from "./health-status-card";

const report = (overrides: Record<string, unknown> = {}) => ({
  data: {
    status: "ok",
    version: "0.1.0",
    uptimeSeconds: 3_725,
    checks: { database: { status: "up", latencyMs: 4 } },
    ...overrides,
  },
});

function stubFetch(...responses: Array<Response | Error>) {
  const fetchMock = vi.fn<typeof fetch>();
  for (const response of responses) {
    if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
    else fetchMock.mockResolvedValueOnce(response);
  }
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("HealthStatusCard", () => {
  it("calls the health endpoint through the proxy path and shows Operational", async () => {
    const fetchMock = stubFetch(jsonResponse(report()));

    renderWithQueryClient(<HealthStatusCard />);

    expect(await screen.findByText("Operational")).toBeInTheDocument();
    expect(screen.getByText("0.1.0")).toBeInTheDocument();
    expect(screen.getByText("1h 2m")).toBeInTheDocument();
    expect(screen.getByText("Up")).toBeInTheDocument();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/v1/health");
  });

  it("shows Degraded with the failing dependency when the API answers 503", async () => {
    stubFetch(
      jsonResponse(
        report({
          status: "unavailable",
          checks: { database: { status: "down", latencyMs: 2000 } },
        }),
        {
          status: 503,
        },
      ),
    );

    renderWithQueryClient(<HealthStatusCard />);

    expect(await screen.findByText("Degraded")).toBeInTheDocument();
    expect(screen.getByText("Down")).toBeInTheDocument();
  });

  it("shows Unreachable with a reference when the proxy cannot reach the API", async () => {
    stubFetch(new Response("Internal Server Error", { status: 500 }));

    renderWithQueryClient(<HealthStatusCard />);

    expect(await screen.findByText("Unreachable")).toBeInTheDocument();
    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Reference:/)).toBeInTheDocument();
  });

  it("checks again on demand", async () => {
    const fetchMock = stubFetch(new TypeError("Failed to fetch"), jsonResponse(report()));

    renderWithQueryClient(<HealthStatusCard />);
    expect(await screen.findByText("Unreachable")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Check again" }));

    expect(await screen.findByText("Operational")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("formatUptime", () => {
  it.each([
    [42, "42s"],
    [125, "2m 5s"],
    [3_725, "1h 2m"],
    [90_061, "1d 1h 1m"],
  ])("formats %i seconds as %s", (seconds, expected) => {
    expect(formatUptime(seconds)).toBe(expected);
  });
});
