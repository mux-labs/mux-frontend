import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
	DEFAULT_LOGIN_REDIRECT,
	getSafeLoginRedirect,
	hasUnsafeHash,
	hasUnsafeSearch,
	isOffOriginValue,
} from "./login-redirect";

const source = readFileSync(new URL("./login-redirect.ts", import.meta.url), "utf8");

describe("getSafeLoginRedirect", () => {
	it.each([
		"/dashboard",
		"/dashboard/analytics",
		"/dashboard/wallets?id=1#top",
		"/dashboard?tab=activity",
	])("allows %s", (input) => {
		expect(getSafeLoginRedirect(input)).toBe(input);
	});

	it.each([
		undefined,
		null,
		"",
		"https://evil.com/dashboard",
		"//evil.com/dashboard",
		"/\\evil.com",
		"%2F%2Fevil.com",
		"javascript:alert(1)",
		"/dashboardevil",
		"/login",
		"/dashboard\n",
		"%E0%A4%A",
		"/dashboard%3Fnext=%2F%2Fevil.com",
		"/dashboard#//evil.com",
		"/dashboard?next=//evil.com",
		"/dashboard?redirect=https://evil.com",
	])("rejects %s", (input) => {
		expect(getSafeLoginRedirect(input)).toBe(DEFAULT_LOGIN_REDIRECT);
	});

	it("falls back to DEFAULT_LOGIN_REDIRECT for non-string input", () => {
		expect(getSafeLoginRedirect(42 as unknown as string)).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
	});

	it("rejects control characters embedded in an otherwise allowed path", () => {
		expect(getSafeLoginRedirect("/dashboard\u0000")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
		expect(getSafeLoginRedirect("/dashboard\r\nSet-Cookie: x")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
	});

	it("rejects backslash-smuggled protocol-relative targets", () => {
		expect(getSafeLoginRedirect("/\\/evil.com")).toBe(DEFAULT_LOGIN_REDIRECT);
		expect(getSafeLoginRedirect("\\\\evil.com")).toBe(DEFAULT_LOGIN_REDIRECT);
	});

	it("rejects query/fragment values that smuggle a second path", () => {
		expect(getSafeLoginRedirect("/dashboard?next=/login")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
		expect(getSafeLoginRedirect("/dashboard#/login")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
	});

	it("accepts an allowlisted prefix with a trailing slash", () => {
		expect(getSafeLoginRedirect("/dashboard/")).toBe("/dashboard/");
	});
});

describe("login redirect guard signatures", () => {
	it("pins isOffOriginValue", () => {
		expect(source).toContain("function isOffOriginValue(value: string): boolean");
		expect(isOffOriginValue("")).toBe(false);
		expect(isOffOriginValue("//evil.com")).toBe(true);
		expect(isOffOriginValue("https://evil.com")).toBe(true);
		expect(isOffOriginValue("/dashboard")).toBe(false);
	});

	it("pins hasUnsafeSearch", () => {
		expect(source).toContain("function hasUnsafeSearch(search: string): boolean");
		expect(hasUnsafeSearch("")).toBe(false);
		expect(hasUnsafeSearch("?next=//evil.com")).toBe(true);
		expect(hasUnsafeSearch("?next=https://evil.com")).toBe(true);
		expect(hasUnsafeSearch("?tab=activity")).toBe(false);
	});

	it("pins hasUnsafeHash", () => {
		expect(source).toContain("function hasUnsafeHash(hash: string): boolean");
		expect(hasUnsafeHash("")).toBe(false);
		expect(hasUnsafeHash("#//evil.com")).toBe(true);
		expect(hasUnsafeHash("#/\\evil.com")).toBe(true);
		expect(hasUnsafeHash("#top")).toBe(false);
	});
});
