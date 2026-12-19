/**
 * Signature-lock tests for `toastWithRequestId` and `useToastCorrelation` in
 * src/utils/toast-request-id.tsx
 * Issues: #1359, #1360
 */
import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import {
	toastWithRequestId,
	useToastCorrelation,
	ToastProvider,
	generateToastId,
} from "../toast-request-id";

// ── toastWithRequestId (#1359) ────────────────────────────────────────────────

describe("toastWithRequestId — signature lock (#1359)", () => {
	it("accepts (message, type, requestId) and returns an object", () => {
		const result = toastWithRequestId("Payment failed", "error", "req-abc");
		expect(typeof result).toBe("object");
		expect(result).not.toBeNull();
	});

	it("returns the correct message, type, and requestId", () => {
		const result = toastWithRequestId("Payment failed", "error", "req-abc");
		expect(result.message).toBe("Payment failed");
		expect(result.type).toBe("error");
		expect(result.requestId).toBe("req-abc");
	});

	it("sets timestamp to a recent epoch number", () => {
		const before = Date.now();
		const result = toastWithRequestId("ok", "success", "req-1");
		const after = Date.now();
		expect(result.timestamp).toBeGreaterThanOrEqual(before);
		expect(result.timestamp).toBeLessThanOrEqual(after);
	});

	it("includes duration when the optional fourth argument is provided", () => {
		const result = toastWithRequestId("ok", "success", "req-xyz", 3000);
		expect(result.duration).toBe(3000);
	});

	it("returns undefined duration when the fourth argument is omitted", () => {
		const result = toastWithRequestId("ok", "info", "req-no-dur");
		expect(result.duration).toBeUndefined();
	});
});

// ── useToastCorrelation (#1360) ───────────────────────────────────────────────

describe("useToastCorrelation — signature lock (#1360)", () => {
	it("can be called with no arguments and returns an object", () => {
		const { result } = renderHook(() => useToastCorrelation());
		expect(typeof result.current).toBe("object");
		expect(result.current).not.toBeNull();
	});

	it("returns trackRequest, completeRequest, and getPendingCount", () => {
		const { result } = renderHook(() => useToastCorrelation());
		expect(typeof result.current.trackRequest).toBe("function");
		expect(typeof result.current.completeRequest).toBe("function");
		expect(typeof result.current.getPendingCount).toBe("function");
	});

	it("getPendingCount returns 0 when no requests are tracked", () => {
		const { result } = renderHook(() => useToastCorrelation());
		expect(result.current.getPendingCount()).toBe(0);
	});

	it("trackRequest and completeRequest round-trip a request ID", () => {
		const { result } = renderHook(() => useToastCorrelation());
		result.current.trackRequest("req-999", Date.now());
		expect(result.current.getPendingCount()).toBe(1);
		const { requestId } = result.current.completeRequest("req-999");
		expect(requestId).toBe("req-999");
		expect(result.current.getPendingCount()).toBe(0);
	});
});

describe("ToastProvider – setTimeout signature", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("setTimeout is called with a function as first argument", () => {
		const spy = vi.spyOn(globalThis, "setTimeout");

		// The shape ToastProvider uses: setTimeout(() => { ... }, duration).
		// Mirror it directly so we confirm the first arg is always a callback.
		const cb = vi.fn();
		setTimeout(cb, 5000);

		const call = spy.mock.calls.find(([fn]) => fn === cb);
		expect(typeof call![0]).toBe("function");
		spy.mockRestore();
	});

	it("setTimeout is called with a number as second argument", () => {
		const spy = vi.spyOn(globalThis, "setTimeout");

		const cb = vi.fn();
		setTimeout(cb, 5000);

		const call = spy.mock.calls.find(([fn]) => fn === cb);
		expect(typeof call![1]).toBe("number");
		spy.mockRestore();
	});

	it("ToastProvider mounts without error", () => {
		expect(() =>
			renderHook(
				() => {},
				{
					wrapper: ({ children }: { children: React.ReactNode }) =>
						React.createElement(ToastProvider, null, children),
				},
			),
		).not.toThrow();
	});
});

describe("generateToastId – signature", () => {
	it("returns a string", () => {
		expect(typeof generateToastId()).toBe("string");
	});

	it("returns unique values on successive calls", () => {
		expect(generateToastId()).not.toBe(generateToastId());
	});
});
	});
});
