import { describe, expect, it } from "vitest";
import { relativeLuminance } from "../contrast";

describe("relativeLuminance – signature", () => {
	it("accepts a single hex string parameter", () => {
		// If the parameter is renamed, removed, or given a different type the
		// TypeScript assignment below will fail to compile.
		const fn: (hex: string) => number = relativeLuminance;
		expect(typeof fn).toBe("function");
	});

	it("returns a number", () => {
		const result = relativeLuminance("#ffffff");
		expect(typeof result).toBe("number");
	});

	it("first error path – throws for an invalid hex string", () => {
		// Guards the specific first error the function raises so that copy or
		// condition changes are caught immediately.
		expect(() => relativeLuminance("not-a-color")).toThrow(
			"Invalid hex color: not-a-color",
		);
	});
});
