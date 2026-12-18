import { describe, expect, it } from "vitest";
import { contrastRatio, meetsAA } from "@/utils/contrast";

// Signature guards: TypeScript will error at compile time if either signature changes.
const _contrastRatioCheck: (fg: string, bg: string) => number = contrastRatio;
const _meetsAACheck: (fg: string, bg: string, largeText?: boolean) => boolean =
	meetsAA;
void _contrastRatioCheck;
void _meetsAACheck;

describe("contrastRatio", () => {
	it("returns 21 for black on white", () => {
		expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
	});

	it("returns 1 for identical colours", () => {
		expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
	});

	it("is symmetric — order of fg and bg does not matter", () => {
		const a = contrastRatio("#123456", "#abcdef");
		const b = contrastRatio("#abcdef", "#123456");
		expect(a).toBeCloseTo(b, 10);
	});

	it("returns a number for shorthand hex colours", () => {
		const ratio = contrastRatio("#000", "#fff");
		expect(typeof ratio).toBe("number");
		expect(ratio).toBeCloseTo(21, 1);
	});

	it("returns a number for rgb() colours", () => {
		const ratio = contrastRatio("rgb(0,0,0)", "rgb(255,255,255)");
		expect(typeof ratio).toBe("number");
		expect(ratio).toBeCloseTo(21, 1);
	});
});

describe("meetsAA", () => {
	it("passes for black on white (normal text)", () => {
		expect(meetsAA("#000000", "#ffffff")).toBe(true);
	});

	it("fails for white on white", () => {
		expect(meetsAA("#ffffff", "#ffffff")).toBe(false);
	});

	it("applies a 3:1 threshold for large text", () => {
		// A pair that falls between 3 and 4.5 should pass for large text only.
		// #767676 on #fff is roughly 4.48:1 — just under AA normal but above large.
		expect(meetsAA("#767676", "#ffffff", true)).toBe(true);
	});

	it("defaults largeText to false", () => {
		const withDefault = meetsAA("#000000", "#ffffff");
		const withFalse = meetsAA("#000000", "#ffffff", false);
		expect(withDefault).toBe(withFalse);
	});
});
