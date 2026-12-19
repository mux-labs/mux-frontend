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
	});

	it("holds the signature and fail-closed behavior of runCheck", async () => {
		const source = readFileSync(
			path.join(process.cwd(), "scripts/husky-guard.ts"),
			"utf8",
		);

		expect(source).toContain(
			"private async runCheck(check: string): Promise<GuardResult>",
		);

		const guard = new HuskyPreCommitGuard({
			checks: ["some-unknown-check"],
			failFast: false,
		});
		const runCheck = (
			guard as unknown as {
				runCheck: (check: string) => Promise<{
					passed: boolean;
					errors: string[];
				}>;
			}
		).runCheck.bind(guard);

		const result = await runCheck("some-unknown-check");

		expect(execSync).not.toHaveBeenCalled();
		expect(result.passed).toBe(false);
		expect(result.errors[0]).toContain("Unsupported pre-commit check");
	});
});
