/**
 * Signature-lock tests for `channel` (via its callers) in src/utils/contrast.ts
 * Issue: #1362
 *
 * `channel` is a private helper — its signature is locked indirectly through
 * the exported `relativeLuminance` function that depends on it.  Any change
 * to `channel`'s parameter type or return value would break `relativeLuminance`
 * and therefore these assertions.
 */
import { describe, expect, it } from "vitest";
import { contrastRatio, meetsAA, relativeLuminance } from "../contrast";

describe("contrast.ts — signature lock (#1362)", () => {
	// relativeLuminance(hex: string): number
	it("relativeLuminance accepts a hex string and returns a number", () => {
		expect(typeof relativeLuminance("#ffffff")).toBe("number");
	});

	it("relativeLuminance accepts a single hex string parameter", () => {
		// If the parameter is renamed, removed, or given a different type the
		// TypeScript assignment below will fail to compile.
		const fn: (hex: string) => number = relativeLuminance;
		expect(typeof fn).toBe("function");
	});

	it("relativeLuminance returns 1 for white and ~0 for black", () => {
		expect(relativeLuminance("#ffffff")).toBeCloseTo(1, 4);
		expect(relativeLuminance("#000000")).toBeCloseTo(0, 4);
	});

	it("relativeLuminance throws for an invalid hex string", () => {
		expect(() => relativeLuminance("not-a-color")).toThrow(
			"Invalid hex color: not-a-color",
		);
	});

	// contrastRatio(fg: string, bg: string): number
	it("contrastRatio accepts two hex strings and returns a number", () => {
		expect(typeof contrastRatio("#ffffff", "#000000")).toBe("number");
	});

	it("contrastRatio returns 21 for black-on-white (maximum contrast)", () => {
		expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 1);
	});

	// meetsAA(fg: string, bg: string, largeText?: boolean): boolean
	it("meetsAA accepts two hex strings and returns a boolean", () => {
		expect(typeof meetsAA("#ffffff", "#000000")).toBe("boolean");
	});

	it("meetsAA returns true for black-on-white (passes AA)", () => {
		expect(meetsAA("#ffffff", "#000000")).toBe(true);
	});

	it("meetsAA returns false for near-identical colours (fails AA)", () => {
		expect(meetsAA("#ffffff", "#eeeeee")).toBe(false);
	});
});
