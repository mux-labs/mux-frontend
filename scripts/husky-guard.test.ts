import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { HuskyPreCommitGuard } from "./husky-guard";

describe("HuskyPreCommitGuard", () => {
	let tmpDir: string;
	let reportPath: string;

	beforeEach(() => {
		tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "husky-guard-"));
		reportPath = path.join(tmpDir, "_guard-report.json");
	});

	afterEach(() => {
		fs.rmSync(tmpDir, { recursive: true, force: true });
		vi.restoreAllMocks();
	});

	it("does not write a report when the guard is disabled", async () => {
		const guard = new HuskyPreCommitGuard({
			enabled: false,
			reportPath,
		});

		await guard.runGuard();

		expect(fs.existsSync(reportPath)).toBe(false);
	});

	it("holds the signature of generateReport", () => {
		const guard = new HuskyPreCommitGuard({ reportPath });
		const generateReport = (
			guard as unknown as {
				generateReport: (skipped?: string[]) => void;
			}
		).generateReport;

		expect(typeof generateReport).toBe("function");
		expect(generateReport.length).toBe(0);
	});

	it("generateReport returns undefined and writes no report when disabled", () => {
		const guard = new HuskyPreCommitGuard({
			enabled: false,
			reportPath,
		});
		const generateReport = (
			guard as unknown as {
				generateReport: (skipped?: string[]) => void;
			}
		).generateReport.bind(guard);

		const result = generateReport([]);

		expect(result).toBeUndefined();
		expect(fs.existsSync(reportPath)).toBe(false);
	});
});
