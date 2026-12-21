import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ApiError } from "@/lib/api";
import { renderWithQueryClient } from "@/test/render";
import { useQuery } from "@tanstack/react-query";

import { EmptyState, ErrorState, LoadingState, PermissionDeniedState, QueryState } from ".";

describe("shared states", () => {
  it("LoadingState announces itself", () => {
    render(<LoadingState label="Loading products…" />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading products…");
  });

  it("ErrorState shows the request reference and retries", async () => {
    const onRetry = vi.fn();
    render(<ErrorState message="Could not load." requestId="req-42" onRetry={onRetry} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Could not load.");
    expect(screen.getByText("req-42")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("EmptyState renders its title and action", () => {
    render(
      <EmptyState title="No products yet" action={<button type="button">Add product</button>} />,
    );
    expect(screen.getByText("No products yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add product" })).toBeInTheDocument();
  });

  it("PermissionDeniedState explains the denial in text", () => {
    render(<PermissionDeniedState />);
    expect(screen.getByRole("alert")).toHaveTextContent("You don't have access to this");
  });
});

function QueryStateHarness({ queryFn }: { queryFn: () => Promise<string[]> }) {
  const query = useQuery({ queryKey: ["test"], queryFn });
  return (
    <QueryState
      query={query}
      isEmpty={(items) => items.length === 0}
      empty={<EmptyState title="No items" />}
    >
      {(items) => (
        <ul>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </QueryState>
  );
}

describe("QueryState", () => {
  it("shows loading, then the data", async () => {
    renderWithQueryClient(<QueryStateHarness queryFn={async () => ["Rice"]} />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("Rice")).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    renderWithQueryClient(<QueryStateHarness queryFn={async () => []} />);
    expect(await screen.findByText("No items")).toBeInTheDocument();
  });

  it("shows permission denied for a 403", async () => {
    renderWithQueryClient(
      <QueryStateHarness
        queryFn={() =>
          Promise.reject(new ApiError({ status: 403, code: "forbidden", message: "No." }))
        }
      />,
    );
    expect(await screen.findByText("You don't have access to this")).toBeInTheDocument();
  });

  it("shows the API message and reference for other errors", async () => {
    renderWithQueryClient(
      <QueryStateHarness
        queryFn={() =>
          Promise.reject(
            new ApiError({
              status: 503,
              code: "service_unavailable",
              message: "Try later.",
              requestId: "r-1",
            }),
          )
        }
      />,
    );
    expect(await screen.findByText("Try later.")).toBeInTheDocument();
    expect(screen.getByText("r-1")).toBeInTheDocument();
  });
});

describe("QueryState shop access", () => {
  it("explains a suspended shop instead of a generic error", async () => {
    renderWithQueryClient(
      <QueryStateHarness
        queryFn={() =>
          Promise.reject(new ApiError({ status: 403, code: "shop_inactive", message: "x" }))
        }
      />,
    );
    expect(await screen.findByText("This shop is not active")).toBeInTheDocument();
    expect(screen.getByText(/suspended/)).toBeInTheDocument();
  });
});
