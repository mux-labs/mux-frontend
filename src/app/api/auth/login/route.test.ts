import { describe, expect, it } from "vitest";
import { NextResponse } from "next/server";
import {
	authenticate,
	DEFAULT_SESSION_MAX_AGE_SECONDS,
	parseMaxAge,
	POST,
	redactEmail,
} from "./route";

describe("parseMaxAge", () => {
	it("accepts a Record<string, unknown> payload and returns a number", () => {
		const payload: Record<string, unknown> = { expiresIn: 120 };
		const result: number = parseMaxAge(payload);
		expect(result).toBe(120);
	});

	it("falls back to the default when expiresIn/expires_in is missing", () => {
		expect(parseMaxAge({})).toBe(DEFAULT_SESSION_MAX_AGE_SECONDS);
	});

	it("falls back to the default max age for an unauthorized payload", () => {
		expect(parseMaxAge({ error: "unauthorized" })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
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

describe("authenticate", () => {
	it("keeps the (email, password) call shape", () => {
		const authenticateFn: (
			email: string,
			password: string,
		) => Promise<unknown> = authenticate;
		expect(authenticateFn.length).toBe(2);
	});

	it("returns null for empty credentials", async () => {
		await expect(authenticate("", "")).resolves.toBeNull();
	});

	it("returns null for unauthorized credentials", async () => {
		await expect(
			authenticate("unknown@example.com", "wrong-password"),
		).resolves.toBeNull();
	});
});

describe("redactEmail", () => {
	it("keeps the (email: string) => string signature", () => {
		const redactEmailFn: (email: string) => string = redactEmail;
		expect(redactEmailFn.length).toBe(1);
	});

	it("returns a string for an empty input", () => {
		const result: string = redactEmail("");
		expect(typeof result).toBe("string");
	});

	it("returns a string for an unauthorized input", () => {
		const result: string = redactEmail("unknown@example.com");
		expect(typeof result).toBe("string");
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
