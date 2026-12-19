import { describe, expect, it } from "vitest";
import {
	getLoginErrorMessage,
	LOGIN_GENERIC_ERROR,
	LOGIN_RATE_LIMITED_ERROR,
	LOGIN_UNAVAILABLE_ERROR,
} from "../login-copy";

describe("getLoginErrorMessage – signature", () => {
	it("accepts number | undefined and returns string", () => {
		// TypeScript compile-time guard: the assignment fails if the parameter
		// type or return type changes.
		const fn: (status: number | undefined) => string = getLoginErrorMessage;
		expect(typeof fn(200)).toBe("string");
	});

	it("first error return – 400 yields LOGIN_GENERIC_ERROR", () => {
		// Locks the first error path so copy or condition changes are caught.
		expect(getLoginErrorMessage(400)).toBe(LOGIN_GENERIC_ERROR);
	});

	it("returns LOGIN_RATE_LIMITED_ERROR for 429", () => {
		expect(getLoginErrorMessage(429)).toBe(LOGIN_RATE_LIMITED_ERROR);
	});

	it("returns LOGIN_UNAVAILABLE_ERROR for 500", () => {
		expect(getLoginErrorMessage(500)).toBe(LOGIN_UNAVAILABLE_ERROR);
	});

	it("returns LOGIN_UNAVAILABLE_ERROR when status is undefined", () => {
		expect(getLoginErrorMessage(undefined)).toBe(LOGIN_UNAVAILABLE_ERROR);
	});
});
