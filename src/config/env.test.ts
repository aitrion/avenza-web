import { parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("accepts an http origin and normalises it", () => {
    expect(parseServerEnv({ API_ORIGIN: "http://localhost:8080/" })).toEqual({
      API_ORIGIN: "http://localhost:8080",
    });
  });

  it("accepts https", () => {
    expect(parseServerEnv({ API_ORIGIN: "https://api.example.com" }).API_ORIGIN).toBe(
      "https://api.example.com",
    );
  });

  it.each([
    ["missing", undefined],
    ["not a URL", "localhost:8080"],
    ["wrong protocol", "ftp://example.com"],
    ["has a path", "http://localhost:8080/api/v1"],
  ])("rejects a %s API_ORIGIN with a readable message", (_label, value) => {
    expect(() => parseServerEnv({ API_ORIGIN: value })).toThrow(
      /Invalid environment configuration[\s\S]*API_ORIGIN/,
    );
  });

  it.each(["not a url", "localhost:8080", "http://localhost:8080/api"])(
    "reports one message for %j",
    (value) => {
      expect(() => parseServerEnv({ API_ORIGIN: value })).toThrow(
        /^Invalid environment configuration:\n {2}- API_ORIGIN: [^\n]+\nCopy/,
      );
    },
  );
});
