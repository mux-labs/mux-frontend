import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { BALANCE_REFRESH_FAILED, useBalanceRefresh } from "./balance-refresh";
import {
	findRoute,
	generateRouteDoc,
	validateRouteConsistency,
} from "./route-skeletons";

const routeSource = readFileSync(
	new URL("./route-skeletons.ts", import.meta.url),
	"utf8",
);
const balanceSource = readFileSync(
	new URL("./balance-refresh.ts", import.meta.url),
	"utf8",
);

describe("route skeleton signatures (#1373, #1374, #1375)", () => {
	it("pins findRoute and its miss guard", () => {
		expect(routeSource).toContain(
			"export function findRoute(path: string, method: string): RouteSkeleton | undefined",
		);
		expect(findRoute("", "")).toBeUndefined();
		expect(findRoute("/api/v1/wallet/:id", "POST")).toBeUndefined();
		expect(findRoute("/api/v1/wallet/:id", "GET")).toMatchObject({
			name: "Get Wallet",
			method: "GET",
		});
	});

	it("pins validateRouteConsistency and its clean result", () => {
		expect(routeSource).toMatch(
			/export function validateRouteConsistency\(\):\s*\{\s*valid: boolean;\s*violations: string\[\];\s*\}/,
		);
		expect(validateRouteConsistency()).toEqual({ valid: true, violations: [] });
	});

	it("pins generateRouteDoc and its generated document", () => {
		expect(routeSource).toContain("export function generateRouteDoc(): string");
		const doc = generateRouteDoc();
		expect(doc).toContain("# API Route Skeletons");
		expect(doc).toContain("## Version: 1.0.0");
		expect(doc).toContain("- Wallet: /api/v1/wallet");
		expect(doc).toContain(
			"- `GET` `/api/v1/wallet/:id` - Retrieve wallet by ID (v1.0.0)",
		);
		expect(doc.endsWith("\n")).toBe(true);
	});
});

describe("useBalanceRefresh signature (#1371)", () => {
	it("pins the one-argument declaration", () => {
		expect(balanceSource).toMatch(
			/export function useBalanceRefresh\(\s*fetchBalance: \(\) => Promise<number>,\s*\): BalanceRefreshState/,
		);
	});

	it("guards a failed fetch without dropping the last balance", async () => {
		const fetchBalance = vi
			.fn()
			.mockResolvedValueOnce(100)
			.mockRejectedValueOnce(new Error("unauthorized"));

		const { result } = renderHook(() => useBalanceRefresh(fetchBalance));
		await act(async () => {});
		expect(fetchBalance).toHaveBeenCalledTimes(1);
		expect(result.current.balance).toBe(100);

		await act(async () => {
			await result.current.refresh();
		});
		expect(result.current.error).toBe(BALANCE_REFRESH_FAILED);
		expect(result.current.balance).toBe(100);
		expect(result.current.refreshing).toBe(false);
	});
});
