import { describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useInFlightAction } from "../in-flight-action";

describe("useInFlightAction – async signature", () => {
	it("run is a function", () => {
		const action = vi.fn().mockResolvedValue("ok");
		const { result } = renderHook(() => useInFlightAction(action));
		expect(typeof result.current.run).toBe("function");
	});

	it("run returns a Promise (satisfies Promise<R | undefined>)", () => {
		const action = vi.fn().mockResolvedValue("ok");
		const { result } = renderHook(() => useInFlightAction(action));
		let returnValue: unknown;
		act(() => {
			returnValue = result.current.run();
		});
		expect(returnValue).toBeInstanceOf(Promise);
	});

	it("run resolves to the action result – first return value", async () => {
		// Guards the specific resolved value so changes to what the wrapper
		// returns on a successful first call are caught.
		const action = vi.fn().mockResolvedValue("first-result");
		const { result } = renderHook(() => useInFlightAction(action));
		let resolved: unknown;
		await act(async () => {
			resolved = await result.current.run();
		});
		expect(resolved).toBe("first-result");
	});

	it("run resolves to undefined when already in-flight", async () => {
		let resolve!: (v: string) => void;
		const action = vi.fn(
			() => new Promise<string>((r) => { resolve = r; }),
		);
		const { result } = renderHook(() => useInFlightAction(action));

		act(() => { result.current.run(); });

		let second: unknown = "sentinel";
		await act(async () => {
			second = await result.current.run();
		});
		expect(second).toBeUndefined();

		act(() => { resolve("done"); });
	});
});
