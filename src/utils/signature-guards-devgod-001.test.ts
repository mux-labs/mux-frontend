import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_LOGIN_REDIRECT, getSafeLoginRedirect } from "./login-redirect";
import {
	chunkIds,
	idempotencyKeyFor,
	normalizeNotificationIds,
} from "./notifications-mark-read";

const notificationSource = readFileSync(
	new URL("./notifications-mark-read.ts", import.meta.url),
	"utf8",
);
const loginSource = readFileSync(
	new URL("./login-redirect.ts", import.meta.url),
	"utf8",
);

describe("notifications mark-read signatures (#1381, #1382, #1383)", () => {
	it("pins idempotencyKeyFor and its empty-input value", () => {
		expect(notificationSource).toContain(
			"export function idempotencyKeyFor(ids: readonly string[]): string",
		);
		expect(idempotencyKeyFor([])).toBe("mark-read:");
		expect(idempotencyKeyFor(["b", "a", "b"])).toBe("mark-read:a,b,b");
	});

	it("pins chunkIds and its empty-input value", () => {
		expect(notificationSource).toMatch(
			/export function chunkIds\(\s*ids: readonly string\[\],\s*size = MARK_READ_MAX_BATCH,\s*\): string\[\]\[\]/,
		);
		expect(chunkIds([])).toEqual([]);
		expect(chunkIds(["a", "b", "c"], 2)).toEqual([["a", "b"], ["c"]]);
	});

	it("pins normalizeNotificationIds and its rejection of invalid ids", () => {
		expect(notificationSource).toMatch(
			/export function normalizeNotificationIds\(\s*ids: readonly string\[\]\s*\): \{\s*valid: string\[\];\s*invalid: string\[\];\s*\}/,
		);
		expect(normalizeNotificationIds([])).toEqual({ valid: [], invalid: [] });
		expect(normalizeNotificationIds(["good_1", "", "bad id!", "../x"])).toEqual({
			valid: ["good_1"],
			invalid: ["", "bad id!", "../x"],
		});
	});
});

describe("getSafeLoginRedirect signature (#1380)", () => {
	it("pins the declaration and the deny-by-default guard", () => {
		expect(loginSource).toContain(
			"export function getSafeLoginRedirect(callbackUrl?: string | null): string",
		);
		expect(getSafeLoginRedirect()).toBe(DEFAULT_LOGIN_REDIRECT);
		expect(getSafeLoginRedirect("")).toBe(DEFAULT_LOGIN_REDIRECT);
		expect(getSafeLoginRedirect("//evil.com/dashboard")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
		expect(getSafeLoginRedirect("javascript:alert(1)")).toBe(
			DEFAULT_LOGIN_REDIRECT,
		);
		expect(getSafeLoginRedirect("/dashboard")).toBe("/dashboard");
	});
});
