import { describe, expect, it } from "vitest";
import {
	AUDIT_ERROR_CODES,
	parseAuditPage,
	type AuditPage,
} from "./pagination";

describe("parseAuditPage signature and guard", () => {
	it("accepts (body: unknown, limit: number) and returns AuditPage | null", () => {
		const fn: (body: unknown, limit: number) => AuditPage | null =
			parseAuditPage;
		expect(typeof fn).toBe("function");
		expect(fn.length).toBe(2);
	});

	it("returns null for an empty body", () => {
		const result = parseAuditPage({}, 50);
		expect(result).toBeNull();
	});

	it("returns null for an unauthorized body", () => {
		const result = parseAuditPage(
			{ error: AUDIT_ERROR_CODES.UNAUTHORIZED },
			50,
		);
		expect(result).toBeNull();
	});
});
