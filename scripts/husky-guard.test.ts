import { describe, expect, it, vi } from "vitest";
import { HuskyPreCommitGuard } from "./husky-guard";

describe("HuskyPreCommitGuard", () => {
	it("returns true from preCommit when the guard is disabled", async () => {
		const guard = new HuskyPreCommitGuard({ enabled: false });
		const result = await guard.preCommit();
		expect(result).toBe(true);
	});

	it("holds the preCommit signature as async preCommit(): Promise<boolean>", () => {
		const guard = new HuskyPreCommitGuard({ enabled: false });
		const preCommit = guard.preCommit;
		expect(preCommit.length).toBe(0);
		const result = preCommit.call(guard);
		expect(result).toBeInstanceOf(Promise);
		return expect(result).resolves.toBe(true);
	});

	it("blocks and returns false when a check fails and blockOnFailures is enabled", async () => {
		const guard = new HuskyPreCommitGuard({
			enabled: true,
			blockOnFailures: true,
			checks: ["unsupported-check"],
			failFast: true,
			reportPath: ".husky/_guard-report.test.json",
		});
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			const result = await guard.preCommit();
			expect(result).toBe(false);
			expect(errorSpy).toHaveBeenCalledWith("Pre-commit guard failed. Commit blocked.");
		} finally {
			errorSpy.mockRestore();
		}
	});
});
