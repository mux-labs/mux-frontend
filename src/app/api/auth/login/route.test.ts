import { describe, expect, it } from "vitest";
import {
	authenticate,
	DEFAULT_SESSION_MAX_AGE_SECONDS,
	parseMaxAge,
	redactEmail,
} from "./route";

describe("parseMaxAge", () => {
	it("accepts a Record<string, unknown> payload and returns a number", () => {
		const payload: Record<string, unknown> = { expiresIn: 120 };
		const result: number = parseMaxAge(payload);
		expect(result).toBe(120);
	});

	it("falls back to the default max age for an empty payload", () => {
		expect(parseMaxAge({})).toBe(DEFAULT_SESSION_MAX_AGE_SECONDS);
	});

	it("falls back to the default max age for an unauthorized payload", () => {
		expect(parseMaxAge({ error: "unauthorized" })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
	});

	it("falls back to the default max age for non-positive or invalid values", () => {
		expect(parseMaxAge({ expiresIn: 0 })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
		expect(parseMaxAge({ expiresIn: -5 })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
		expect(parseMaxAge({ expiresIn: "not-a-number" })).toBe(
			DEFAULT_SESSION_MAX_AGE_SECONDS,
		);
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
