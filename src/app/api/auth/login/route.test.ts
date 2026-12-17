import { describe, expect, it } from "vitest";
import { NextResponse } from "next/server";
import {
	DEFAULT_SESSION_MAX_AGE_SECONDS,
	parseMaxAge,
	POST,
} from "./route";

describe("parseMaxAge", () => {
	it("falls back to the default when expiresIn/expires_in is missing", () => {
		expect(parseMaxAge({})).toBe(DEFAULT_SESSION_MAX_AGE_SECONDS);
	});

	it("falls back to the default when the upstream value is unusable", () => {
		expect(parseMaxAge({ expiresIn: 0 })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
		expect(parseMaxAge({ expiresIn: -10 })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
		expect(parseMaxAge({ expiresIn: "not-a-number" })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
		expect(parseMaxAge({ expires_in: Number.POSITIVE_INFINITY })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
	});

	it("honors a usable upstream expiry so the cookie stays aligned with the token", () => {
		expect(parseMaxAge({ expiresIn: 900 })).toBe(900);
		expect(parseMaxAge({ expires_in: "1200" })).toBe(1200);
		expect(parseMaxAge({ expiresIn: 42.9 })).toBe(42);
	});
});

describe("POST /api/auth/login", () => {
	it("keeps the (request: Request) => Promise<NextResponse> signature", () => {
		const handler: (request: Request) => Promise<NextResponse> = POST;
		expect(typeof handler).toBe("function");
		expect(handler.length).toBe(1);
	});

	it("returns AUTH_LOGIN_INVALID_BODY for an empty body", async () => {
		const request = new Request("http://localhost/api/auth/login", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "{}",
		});

		const response = await POST(request);

		expect(response).toBeInstanceOf(NextResponse);
		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: { code: "AUTH_LOGIN_INVALID_BODY" },
		});
	});

	it("returns AUTH_LOGIN_INVALID_BODY for malformed JSON", async () => {
		const request = new Request("http://localhost/api/auth/login", {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: "not-json",
		});

		const response = await POST(request);

		expect(response.status).toBe(400);
		await expect(response.json()).resolves.toEqual({
			error: { code: "AUTH_LOGIN_INVALID_BODY" },
		});
	});
});
	});
});
