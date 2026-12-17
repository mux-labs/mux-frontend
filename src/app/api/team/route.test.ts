import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextResponse } from "next/server";

const authMock = vi.fn();
const rateLimitMock = vi.fn();

vi.mock("@/lib/auth", () => ({ auth: authMock }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: rateLimitMock }));

import { GET } from "./route";

describe("GET /api/team", () => {
  beforeEach(() => {
    authMock.mockReset();
    rateLimitMock.mockReset();
    rateLimitMock.mockResolvedValue({ ok: true });
  });

  it("returns 401 when there is no session", async () => {
    authMock.mockResolvedValue(null);

    const res = await GET();

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("returns 429 when rate limited", async () => {
    authMock.mockResolvedValue({ user: { id: "user-1" } });
    rateLimitMock.mockResolvedValue({ ok: false });

    const res = await GET();

    expect(res.status).toBe(429);
    const body = await res.json();
    expect(body.error).toBe("Too many requests");
    expect(body.correlationId).toBeTruthy();
    expect(res.headers.get("x-correlation-id")).toBe(body.correlationId);
  });

  it("returns a correlation id for an authenticated request", async () => {
    authMock.mockResolvedValue({ user: { id: "user-1" } });

    const res = await GET();

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.correlationId).toBeTruthy();
    expect(res.headers.get("x-correlation-id")).toBe(body.correlationId);
    expect(rateLimitMock).toHaveBeenCalledWith("team:user-1");
  });
});
