import { describe, expect, it } from "vitest";
import { isAuthorized } from "./guards";

describe("isAuthorized", () => {
  it("accepts a Request and returns a boolean", () => {
    const result = isAuthorized(new Request("http://localhost/api/api-keys"));
    expect(typeof result).toBe("boolean");
  });

  it("denies an empty/unauthorized request", () => {
    expect(isAuthorized(new Request("http://localhost/api/api-keys"))).toBe(false);
  });

  it("denies a malformed authorization header without a token", () => {
    const request = new Request("http://localhost/api/api-keys", {
      headers: { authorization: "Bearer" },
    });
    expect(isAuthorized(request)).toBe(false);
  });

  it("denies an unsupported scheme", () => {
    const request = new Request("http://localhost/api/api-keys", {
      headers: { authorization: "Basic abc123" },
    });
    expect(isAuthorized(request)).toBe(false);
  });

  it("allows Bearer and ApiKey schemes with a token", () => {
    const bearer = new Request("http://localhost/api/api-keys", {
      headers: { authorization: "Bearer token" },
    });
    const apiKey = new Request("http://localhost/api/api-keys", {
      headers: { authorization: "ApiKey token" },
    });
    expect(isAuthorized(bearer)).toBe(true);
    expect(isAuthorized(apiKey)).toBe(true);
  });
});
