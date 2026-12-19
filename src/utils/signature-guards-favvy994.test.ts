import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { BALANCE_REFRESH_FAILED, useBalanceRefresh } from "./balance-refresh";

const source = readFileSync(
	new URL("./balance-refresh.ts", import.meta.url),
	"utf8",
);

describe("useEffect inside useBalanceRefresh (#1372)", () => {
	it("pins the mount effect declaration", () => {
		expect(source).toMatch(
			/useEffect\(\(\) => \{\s*void refresh\(\);\s*\}, \[refresh\]\);/,
		);
	});

	it("runs the effect once on mount and not on callback re-renders", async () => {
		const fetchBalance = vi.fn().mockResolvedValue(100);
		const { result, rerender } = renderHook(() =>
			useBalanceRefresh(() => fetchBalance()),
		);

		await act(async () => {});
		expect(fetchBalance).toHaveBeenCalledTimes(1);
		expect(result.current.balance).toBe(100);

		rerender();
		await act(async () => {});
		expect(fetchBalance).toHaveBeenCalledTimes(1);
	});

	it("keeps the current state when the effect's fetch is rejected", async () => {
		const fetchBalance = vi.fn().mockRejectedValue(new Error("unauthorized"));
		const { result } = renderHook(() => useBalanceRefresh(fetchBalance));

		await act(async () => {});
		expect(fetchBalance).toHaveBeenCalledTimes(1);
		expect(result.current.balance).toBeNull();
		expect(result.current.error).toBe(BALANCE_REFRESH_FAILED);
		expect(result.current.refreshing).toBe(false);
	});
});
