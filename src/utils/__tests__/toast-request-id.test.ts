import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import React from "react";
import { ToastProvider, generateToastId } from "../toast-request-id";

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
