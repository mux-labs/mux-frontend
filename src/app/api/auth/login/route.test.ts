import { describe, expect, it } from "vitest";
import {
	DEFAULT_SESSION_MAX_AGE_SECONDS,
	parseMaxAge,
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
