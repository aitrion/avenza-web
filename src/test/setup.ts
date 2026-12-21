import "@testing-library/jest-dom/vitest";

// jsdom lacks ResizeObserver, which Radix primitives (Switch, Tabs) use for sizing.
if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
