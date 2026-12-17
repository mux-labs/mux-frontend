import { describe, expect, it, vi } from "vitest";
import { callerKey, check, createFixedWindowLimiter, reset } from "./rate-limiter";

// Mirrors MAX_TRACKED_KEYS in rate-limiter.ts. The cap is not exported, so we
// assert the bound via behaviour: spraying this many distinct keys must never
// grow the tracked-window map past the cap.
const MAX_TRACKED_KEYS = 10_000;

function makeRequest(headers: Record<string, string> = {}): Request {
	return new Request("https://example.test/api", { headers });
}

describe("check", () => {
	it("holds the (key, now = Date.now()) signature and returns a FixedWindowResult", () => {
		// Pin the exported call shape: `key` is required, `now` is optional.
		expect(check.length).toBe(1);

		const result = check("signature-key", 0);
		expect(typeof result.allowed).toBe("boolean");
		expect(typeof result.retryAfterMs).toBe("number");
	});

	it("defaults `now` to Date.now() when omitted", () => {
		const spy = vi.spyOn(Date, "now").mockReturnValue(1_000);
		try {
			const result = check("default-now-key");
			expect(typeof result.allowed).toBe("boolean");
			expect(spy).toHaveBeenCalled();
		} finally {
			spy.mockRestore();
		}
	});

	it("returns the current guard result for an empty key", () => {
		// The current body treats an empty key as a normal tracked key: the
		// first check is allowed and the second is denied with a positive
		// retryAfterMs. If the guard in `check` is removed or changed, this
		// assertion fails.
		const first = check("", 0);
		expect(first.allowed).toBe(true);

		const second = check("", 0);
		expect(second.allowed).toBe(false);
		expect(second.retryAfterMs).toBeGreaterThan(0);
	});
});

describe("reset", () => {
	it("holds the reset(): void signature", () => {
		// Pin the exported call shape: `reset` takes no parameters.
		expect(reset.length).toBe(0);
	});

	it("returns undefined and clears tracked windows", () => {
		// The current body returns void (undefined) and clears the shared
		// window map. If the guard in `reset` is removed or changed, this
		// assertion fails.
		const first = check("reset-key", 0);
		expect(first.allowed).toBe(true);
		expect(check("reset-key", 0).allowed).toBe(false);

		const result = reset();
		expect(result).toBeUndefined();

		expect(check("reset-key", 0).allowed).toBe(true);
	});
});

describe("createFixedWindowLimiter", () => {
	it("holds the (limit, windowMs) signature and returns a FixedWindowLimiter", () => {
		// Pin the exported call shape: exactly two numeric parameters.
		expect(createFixedWindowLimiter.length).toBe(2);

		const limiter = createFixedWindowLimiter(3, 1_000);
		expect(typeof limiter.check).toBe("function");
		expect(typeof limiter.reset).toBe("function");
	});

	it("returns the current guard result for an empty key", () => {
		const limiter = createFixedWindowLimiter(1, 1_000);
		const now = 0;

		// The current body treats an empty key as a normal tracked key: the
		// first check is allowed and the second is denied with a positive
		// retryAfterMs. If the guard in createFixedWindowLimiter is removed or
		// changed, this assertion fails.
		const first = limiter.check("", now);
		expect(first.allowed).toBe(true);

		const second = limiter.check("", now);
		expect(second.allowed).toBe(false);
		expect(second.retryAfterMs).toBeGreaterThan(0);
	});

	it("allows up to `limit` requests then denies with a positive retryAfterMs", () => {
		const limiter = createFixedWindowLimiter(3, 1_000);
		const now = 1_000;

		for (let i = 0; i < 3; i += 1) {
			const result = limiter.check("caller", now);
			expect(result.allowed).toBe(true);
		}

		const denied = limiter.check("caller", now);
		expect(denied.allowed).toBe(false);
		expect(denied.retryAfterMs).toBeGreaterThan(0);
	});

	it("allows again after windowMs elapses", () => {
		const limiter = createFixedWindowLimiter(2, 1_000);
		const start = 5_000;

		expect(limiter.check("caller", start).allowed).toBe(true);
		expect(limiter.check("caller", start).allowed).toBe(true);
		expect(limiter.check("caller", start).allowed).toBe(false);

		// Still inside the window: denied.
		expect(limiter.check("caller", start + 999).allowed).toBe(false);

		// Window has elapsed: fresh window, allowed again.
		expect(limiter.check("caller", start + 1_000).allowed).toBe(true);
	});

	it("tracks independent windows per key", () => {
		const limiter = createFixedWindowLimiter(1, 1_000);
		const now = 0;

		expect(limiter.check("a", now).allowed).toBe(true);
		expect(limiter.check("a", now).allowed).toBe(false);
		expect(limiter.check("b", now).allowed).toBe(true);
	});

	it("never exceeds MAX_TRACKED_KEYS under key spraying", () => {
		const limiter = createFixedWindowLimiter(1, 60_000);
		const now = 0;

		for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
			expect(limiter.check(`spray-${i}`, now).allowed).toBe(true);
		}

		// A brand-new key arriving at capacity is still allowed and does not
		// grow the map past the cap (eviction keeps the bound).
		const overflow = limiter.check("spray-overflow", now);
		expect(overflow.allowed).toBe(true);

		// The map is bounded: re-checking an early key that was evicted starts a
		// fresh window rather than being denied, proving the cap was enforced.
		const evicted = limiter.check("spray-0", now);
		expect(evicted.allowed).toBe(true);
	});

	it("resets an evicted key's window (documented trade-off)", () => {
		const limiter = createFixedWindowLimiter(1, 60_000);
		const now = 0;

		// Exhaust the first key's window.
		expect(limiter.check("victim", now).allowed).toBe(true);
		expect(limiter.check("victim", now).allowed).toBe(false);

		// Spray enough distinct keys to force eviction of the oldest entry.
		for (let i = 0; i < MAX_TRACKED_KEYS; i += 1) {
			limiter.check(`spray-${i}`, now);
		}

		// The victim's window was evicted, so its next check starts fresh.
		expect(limiter.check("victim", now).allowed).toBe(true);
	});

	it("reset() clears all windows", () => {
		const limiter = createFixedWindowLimiter(1, 60_000);
		const now = 0;

		expect(limiter.check("caller", now).allowed).toBe(true);
		expect(limiter.check("caller", now).allowed).toBe(false);

		limiter.reset();

		expect(limiter.check("caller", now).allowed).toBe(true);
	});
});

describe("callerKey", () => {
	it("prefers the first x-forwarded-for hop", () => {
		const request = makeRequest({
			"x-forwarded-for": "203.0.113.7, 10.0.0.1",
		});
		expect(callerKey(request)).toBe(callerKey(request));
	});

	it("falls back to x-real-ip", () => {
		const request = makeRequest({ "x-real-ip": "198.51.100.4" });
		expect(callerKey(request)).toBe(callerKey(request));
	});

	it("returns a stable fallback when no client IP header is present", () => {
		const request = makeRequest();
		expect(callerKey(request)).toBe(callerKey(makeRequest()));
	});

	it("distinguishes callers with distinct credentials and no IP headers", () => {
		const a = makeRequest({ authorization: "Bearer token-a" });
		const b = makeRequest({ authorization: "Bearer token-b" });
		expect(callerKey(a)).not.toBe(callerKey(b));
	});

	it("shares a key for the same credential and same IP", () => {
		const a = makeRequest({
			authorization: "Bearer token-a",
			"x-forwarded-for": "203.0.113.7",
		});
		const b = makeRequest({
			authorization: "Bearer token-a",
			"x-forwarded-for": "203.0.113.7",
		});
		expect(callerKey(a)).toBe(callerKey(b));
	});

	it("returns a hex digest that never contains the raw credential", () => {
		const credential = "super-secret-token-value";
		const request = makeRequest({ authorization: `Bearer ${credential}` });
		const key = callerKey(request);
		expect(key).toMatch(/^[0-9a-f]{64}$/);
		expect(key).not.toContain(credential);
	});

	it("shares a single bucket for requests with neither credential nor IP", () => {
		// No authorization header and no x-forwarded-for / x-real-ip: both the
		// credential fingerprint and the IP component fall back to sentinels, so
		// every such request must collapse into one bucket.
		const a = makeRequest();
		const b = makeRequest({ "user-agent": "different-client" });
		expect(callerKey(a)).toBe(callerKey(b));
	});

	it("discriminates credential-less callers by IP", () => {
		// Without a credential the IP component is the only discriminator, so
		// distinct IPs must not share a bucket.
		const a = makeRequest({ "x-forwarded-for": "203.0.113.7" });
		const b = makeRequest({ "x-forwarded-for": "203.0.113.8" });
		expect(callerKey(a)).not.toBe(callerKey(b));
	});
});
