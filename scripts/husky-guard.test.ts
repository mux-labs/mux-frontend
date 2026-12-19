import { describe, it, expect } from "vitest";
import { HuskyPreCommitGuard } from "./husky-guard";

describe("HuskyPreCommitGuard", () => {
	it("exposes getConfig with no parameters returning a GuardConfig copy", () => {
		const guard = new HuskyPreCommitGuard();
		const getConfig = guard.getConfig;

		// Signature: getConfig takes no arguments and returns a GuardConfig.
		expect(getConfig.length).toBe(0);

		const config = guard.getConfig();
		expect(config).toEqual({
			enabled: true,
			blockOnFailures: true,
			checks: ["lint", "typecheck", "test"],
			failFast: true,
			reportPath: ".husky/_guard-report.json",
		});

		// Returns a copy, not the internal reference.
		config.enabled = false;
		expect(guard.getConfig().enabled).toBe(true);
	});

	it("returns the configured values from getConfig", () => {
		const guard = new HuskyPreCommitGuard({ enabled: false, checks: ["lint"] });
		const config = guard.getConfig();

		expect(config.enabled).toBe(false);
		expect(config.checks).toEqual(["lint"]);
	});
});
