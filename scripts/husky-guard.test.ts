import { describe, expect, it, vi } from "vitest";
import { HuskyPreCommitGuard } from "./husky-guard";

describe("HuskyPreCommitGuard.runGuard", () => {
	it("keeps the no-argument signature and returns an empty result list when no checks are configured", async () => {
		const guard = new HuskyPreCommitGuard({ checks: [], enabled: false });
		const runGuard = guard.runGuard;

		expect(runGuard.length).toBe(0);

		const result = await guard.runGuard();

		expect(result).toEqual([]);
	});

	it("fails the guard when an unsupported check is configured", async () => {
		const guard = new HuskyPreCommitGuard({
			checks: ["unauthorized"],
			enabled: false,
			failFast: true,
		});

		const result = await guard.runGuard();

		expect(result).toHaveLength(1);
		expect(result[0]).toMatchObject({
			passed: false,
			check: "unauthorized",
			errors: ['Unsupported pre-commit check: "unauthorized"'],
			warnings: [],
		});
	});
});
