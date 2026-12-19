import { describe, expect, it } from "vitest";
import {
	MAX_NICKNAME_LENGTH,
	isValidNickname,
	normalizeNickname,
	sanitizeNickname,
} from "./sanitize-nickname";

describe("normalizeNickname", () => {
	it("strips control characters and trims surrounding whitespace", () => {
		expect(normalizeNickname("  \u0000al\u001Fice\u007F  ")).toBe("alice");
	});

	it("HTML-escapes & < > \" '", () => {
		expect(normalizeNickname("a&b<c>d\"e'f")).toBe(
			"a&amp;b&lt;c&gt;d&quot;e&#39;f",
		);
	});

	it("enforces MAX_NICKNAME_LENGTH on the escaped result", () => {
		const input = "&".repeat(MAX_NICKNAME_LENGTH);
		const result = normalizeNickname(input);
		expect(result.length).toBe(MAX_NICKNAME_LENGTH);
		expect(result).toBe("&amp;".repeat(MAX_NICKNAME_LENGTH / 5).slice(0, MAX_NICKNAME_LENGTH));
	});

	it("caps post-escaping so the escaped value never exceeds the limit", () => {
		const input = "<".repeat(MAX_NICKNAME_LENGTH);
		const result = normalizeNickname(input);
		expect(result.length).toBeLessThanOrEqual(MAX_NICKNAME_LENGTH);
		expect(result).toBe("&lt;".repeat(MAX_NICKNAME_LENGTH / 4).slice(0, MAX_NICKNAME_LENGTH));
	});

	it("holds the signature: accepts a string and returns a string", () => {
		const result: string = normalizeNickname("alice");
		expect(typeof result).toBe("string");
	});

	it("returns an empty string for empty or whitespace-only input", () => {
		expect(normalizeNickname("")).toBe("");
		expect(normalizeNickname("   ")).toBe("");
	});
});

describe("sanitizeNickname", () => {
	it("holds the signature: accepts a string and returns a string", () => {
		const result: string = sanitizeNickname("alice");
		expect(typeof result).toBe("string");
	});

	it("returns the current guard value for empty input", () => {
		expect(sanitizeNickname("")).toBe("");
	});

	it("returns the current guard value for unauthorized input", () => {
		expect(sanitizeNickname("   ")).toBe("");
	});
});

describe("isValidNickname", () => {
	it("holds the signature: accepts a string and returns a boolean", () => {
		const result: boolean = isValidNickname("alice");
		expect(typeof result).toBe("boolean");
	});

	it("returns the current guard value for empty input", () => {
		expect(isValidNickname("")).toBe(false);
	});

	it("returns the current guard value for unauthorized input", () => {
		expect(isValidNickname("   ")).toBe(false);
	});
});
