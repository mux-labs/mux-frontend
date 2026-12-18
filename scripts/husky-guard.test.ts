import { describe, expect, it } from "vitest";
import { HuskyPreCommitGuard } from "./husky-guard";

describe("HuskyPreCommitGuard.getResults", () => {
	it("takes no arguments and returns an empty array before any run", () => {
		const guard = new HuskyPreCommitGuard();
		const getResults: () => unknown[] = guard.getResults.bind(guard);
		expect(getResults.length).toBe(0);
		expect(getResults()).toEqual([]);
	});

	it("returns a defensive copy of the stored results", () => {
		const guard = new HuskyPreCommitGuard();
		const first = guard.getResults();
		first.push({
			passed: false,
			check: "lint",
			duration: 0,
			errors: ["injected"],
			warnings: [],
		});
		expect(guard.getResults()).toEqual([]);
	});
});
