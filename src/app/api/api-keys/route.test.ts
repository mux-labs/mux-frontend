import { describe, expect, it } from "vitest";
import { auditEntries, parseRangeDays, POST } from "./route";

function postRequest(body: unknown): Request {
  return new Request("http://localhost/api/api-keys", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function errorCode(response: Response): Promise<string | undefined> {
  const json = (await response.json()) as {
    error?: { code?: string };
  };
  return json.error?.code;
}

describe("parseRangeDays", () => {
  it("rejects an audit range above 90 days", () => {
    expect(parseRangeDays("91")).toBeNull();
  });

  it("rejects a range of 0 days", () => {
    expect(parseRangeDays("0")).toBeNull();
  });

  it("defaults to 30 days when the parameter is missing", () => {
    expect(parseRangeDays(null)).toBe(30);
  });
});

describe("auditEntries", () => {
  it("holds the signature and rejects an empty keyId", async () => {
    const result = await auditEntries("", "create", "success", 10);
    expect(result).toEqual({ ok: false, error: "keyId is required" });
  });

  it("holds the signature and rejects an unauthorized action", async () => {
    const result = await auditEntries("key_1", null, null, 10);
    expect(result).toEqual({ ok: false, error: "action is required" });
  });
});

describe("POST /api/api-keys confirmation guard", () => {
  it("rejects rotate without confirm:true with 400 API_KEY_CONFIRMATION_REQUIRED", async () => {
    const response = await POST(postRequest({ action: "rotate", id: "key_1" }));
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("API_KEY_CONFIRMATION_REQUIRED");
  });

  it("rejects revoke without confirm:true with 400 API_KEY_CONFIRMATION_REQUIRED", async () => {
    const response = await POST(postRequest({ action: "revoke", id: "key_1" }));
    expect(response.status).toBe(400);
    expect(await errorCode(response)).toBe("API_KEY_CONFIRMATION_REQUIRED");
  });

  it("does not require confirm for create", async () => {
    const response = await POST(postRequest({ action: "create", name: "ci" }));
    expect(await errorCode(response)).not.toBe("API_KEY_CONFIRMATION_REQUIRED");
  });
});
