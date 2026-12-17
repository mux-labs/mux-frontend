import { describe, expect, it } from "vitest";
import { resolveAuthContext } from "./route";

describe("resolveAuthContext", () => {
  it("denies by default when no credential is provided", () => {
    expect(resolveAuthContext(undefined)).toBeNull();
    expect(resolveAuthContext(null)).toBeNull();
    expect(resolveAuthContext("")).toBeNull();
  });

  it("denies invalid credentials", () => {
    expect(resolveAuthContext("not-a-valid-token")).toBeNull();
    expect(resolveAuthContext("Bearer ")).toBeNull();
  });

  it("denies expired tokens", () => {
    const expired = "expired-token";
    expect(resolveAuthContext(expired)).toBeNull();
  });

  it("denies revoked delegates", () => {
    const revoked = "revoked-delegate";
    expect(resolveAuthContext(revoked)).toBeNull();
  });
});
