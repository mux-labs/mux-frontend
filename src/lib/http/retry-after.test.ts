import { describe, expect, it, vi } from "vitest";
import {
	classifyRateLimit,
	DEFAULT_RETRY_AFTER_MS,
	fetchWithRetryAfter,
	formatRetryAfterSeconds,
	formatRetryCountdown,
	MAX_ATTEMPTS,
	MAX_RETRY_AFTER_MS,
	MIN_RETRY_AFTER_MS,
	parseRetryAfter,
	resolveRetryDelayMs,
} from "./retry-after";

const NOW = Date.UTC(2026, 8, 27, 12, 0, 0);

function rateLimited(retryAfter?: string, correlationId?: string): Response {
	const headers = new Headers();
	if (retryAfter !== undefined) headers.set("retry-after", retryAfter);
	if (correlationId !== undefined)
		headers.set("x-correlation-id", correlationId);
	return new Response(null, { status: 429, headers });
}

describe("parseRetryAfter", () => {
	it("parses delta-seconds", () => {
		expect(parseRetryAfter("12", NOW)).toBe(12_000);
		expect(parseRetryAfter(" 0 ", NOW)).toBe(0);
	});

	it("parses an HTTP-date relative to now", () => {
		const at = new Date(NOW + 45_000).toUTCString();
		expect(parseRetryAfter(at, NOW)).toBe(45_000);
	});

	it("treats a past HTTP-date as zero, not negative", () => {
		const at = new Date(NOW - 60_000).toUTCString();
		expect(parseRetryAfter(at, NOW)).toBe(0);
	});

	it.each([
		null,
		undefined,
		"",
		"-5",
		"1.5",
		"soon",
		"x".repeat(65),
	])("rejects malformed value %s", (value) => {
		expect(parseRetryAfter(value, NOW)).toBeNull();
	});

	it("returns milliseconds from now for delta-seconds and HTTP-dates", () => {
		expect(parseRetryAfter("30", NOW)).toBe(30_000);
		expect(parseRetryAfter(new Date(NOW + 90_000).toUTCString(), NOW)).toBe(
			90_000,
		);
	});

	it("returns null when the header is absent or malformed", () => {
		expect(parseRetryAfter(null, NOW)).toBeNull();
		expect(parseRetryAfter(undefined, NOW)).toBeNull();
		expect(parseRetryAfter("", NOW)).toBeNull();
		expect(parseRetryAfter("not-a-date", NOW)).toBeNull();
	});

	it("does not overflow on an enormous delta", () => {
		const parsed = parseRetryAfter("9".repeat(40), NOW);
		expect(parsed).not.toBeNull();
		expect(Number.isFinite(parsed)).toBe(true);
	});
});

describe("resolveRetryDelayMs", () => {
	it("falls back to the default for missing/malformed headers (never 0)", () => {
		expect(resolveRetryDelayMs(null, NOW)).toBe(DEFAULT_RETRY_AFTER_MS);
		expect(resolveRetryDelayMs("garbage", NOW)).toBe(DEFAULT_RETRY_AFTER_MS);
	});

	it("clamps to the floor and ceiling", () => {
		expect(resolveRetryDelayMs("0", NOW)).toBe(MIN_RETRY_AFTER_MS);
		expect(resolveRetryDelayMs("999999", NOW)).toBe(MAX_RETRY_AFTER_MS);
	});

	// Regression coverage for the documented contract: the resolved delay is
	// always clamped to [MIN_RETRY_AFTER_MS, MAX_RETRY_AFTER_MS] and always
	// positive, including the failure path (missing/malformed header).
	it("always returns a clamped, positive delay", () => {
		const pastDate = new Date(NOW - 60_000).toUTCString();
		const futureDate = new Date(NOW + 60 * 60_000).toUTCString();
		const values = [
			null,
			undefined,
			"",
			"garbage",
			"-5",
			"1.5",
			"0",
			"1",
			"999999",
			"9".repeat(40),
			pastDate,
			futureDate,
		];

		for (const value of values) {
			const delay = resolveRetryDelayMs(value, NOW);
			expect(Number.isFinite(delay)).toBe(true);
			expect(delay).toBeGreaterThan(0);
			expect(delay).toBeGreaterThanOrEqual(MIN_RETRY_AFTER_MS);
			expect(delay).toBeLessThanOrEqual(MAX_RETRY_AFTER_MS);
		}
	});

	it("falls back to the default on the failure path, not to retry-immediately", () => {
		expect(resolveRetryDelayMs(undefined, NOW)).toBe(DEFAULT_RETRY_AFTER_MS);
		expect(resolveRetryDelayMs("", NOW)).toBe(DEFAULT_RETRY_AFTER_MS);
		expect(resolveRetryDelayMs("not-a-date", NOW)).toBe(
			DEFAULT_RETRY_AFTER_MS,
		);
	});
});

describe("formatRetryAfterSeconds", () => {
	// Regression coverage for the documented contract: format a delay as a
	// `Retry-After` delta-seconds header value. A change that emits
	// milliseconds, a date, or a fractional/rounded-down value fails here.
	it("formats a delay as delta-seconds", () => {
		expect(formatRetryAfterSeconds(5_000)).toBe("5");
		expect(formatRetryAfterSeconds(MIN_RETRY_AFTER_MS)).toBe("1");
		expect(formatRetryAfterSeconds(MAX_RETRY_AFTER_MS)).toBe("300");
	});

	it("rounds partial seconds up so the client never retries early", () => {
		expect(formatRetryAfterSeconds(1)).toBe("1");
		expect(formatRetryAfterSeconds(1_001)).toBe("2");
		expect(formatRetryAfterSeconds(2_500)).toBe("3");
	});

	it("emits a value parseRetryAfter reads back as delta-seconds", () => {
		const header = formatRetryAfterSeconds(12_000);
		expect(header).toMatch(/^\d+$/);
		expect(parseRetryAfter(header, NOW)).toBe(12_000);
	});
});

describe("classifyRateLimit", () => {
	it("returns null for non-429 responses", () => {
		expect(
			classifyRateLimit(new Response(null, { status: 503 }), NOW),
		).toBeNull();
	});

	it("returns a typed state with retryAt and a safe correlation id", () => {
		const state = classifyRateLimit(rateLimited("5", "corr-123"), NOW);
		expect(state).toEqual({
			code: "RATE_LIMITED",
			retryAfterMs: 5_000,
			retryAt: NOW + 5_000,
			correlationId: "corr-123",
		});
	});

	it("drops unsafe correlation ids instead of rendering them", () => {
		const state = classifyRateLimit(
			rateLimited("5", "<script>alert(1)</script>"),
			NOW,
		);
		expect(state?.correlationId).toBeNull();
	});

	// Regression coverage for the documented contract: classify a response as
	// rate-limited, or null for any other status. A change that drops the 429
	// classification or starts classifying other statuses fails here.
	it("classifies a 429 as rate-limited", () => {
		const state = classifyRateLimit(rateLimited("5"), NOW);
		expect(state).not.toBeNull();
		expect(state?.code).toBe("RATE_LIMITED");
	});

	// Regression coverage for the documented contract: `retryAt` is the epoch
	// ms at which the client may retry. A change that returns a relative delay,
	// a Date, or a value not anchored to `now` fails here.
	it("reports retryAt as the epoch ms at which the client may retry", () => {
		const state = classifyRateLimit(rateLimited("5"), NOW);
		expect(state).not.toBeNull();
		expect(state?.retryAt).toBe(NOW + 5_000);
		expect(state?.retryAt).toBeGreaterThan(NOW);
		expect(state?.retryAt).toBe(state!.retryAfterMs + NOW);
	});

	it("anchors retryAt to the supplied now, not the wall clock", () => {
		const later = NOW + 60_000;
		const state = classifyRateLimit(rateLimited("5"), later);
		expect(state?.retryAt).toBe(later + 5_000);
	});

	// Failure path: a 429 without a usable Retry-After header still yields a
	// retryAt in the future (the documented default), never a past/NaN value.
	it("falls back to a future retryAt when Retry-After is missing or malformed", () => {
		for (const header of [undefined, "", "garbage", "-5"]) {
			const state = classifyRateLimit(rateLimited(header), NOW);
			expect(state).not.toBeNull();
			expect(state?.retryAfterMs).toBe(DEFAULT_RETRY_AFTER_MS);
			expect(state?.retryAt).toBe(NOW + DEFAULT_RETRY_AFTER_MS);
			expect(state?.retryAt).toBeGreaterThan(NOW);
		}
	});

	it.each([200, 201, 204, 301, 400, 401, 403, 404, 500, 502, 503, 504])(
		"returns null for non-rate-limited status %i",
		(status) => {
			expect(classifyRateLimit(new Response(null, { status }), NOW)).toBeNull();
		},
	);

	// Regression coverage for the signature contract: classifyRateLimit takes a
	// Response plus an optional numeric `now` (defaulting to Date.now()). A
	// change to the parameter list or the default fails here.
	it("holds the (response, now = Date.now()) call shape", () => {
		const spy = vi.spyOn(Date, "now").mockReturnValue(NOW);
		try {
			const state = classifyRateLimit(rateLimited("5"));
			expect(state).toEqual({
				code: "RATE_LIMITED",
				retryAfterMs: 5_000,
				retryAt: NOW + 5_000,
				correlationId: null,
			});
		} finally {
			spy.mockRestore();
		}
	});

	// Regression coverage for the guard: an empty or unauthorized response is
	// not rate-limited and must return null.
	it("returns null for empty and unauthorized responses", () => {
		expect(classifyRateLimit(new Response(null), NOW)).toBeNull();
		expect(classifyRateLimit(new Response(null, { status: 401 }), NOW)).toBeNull();
	});
});

describe("fetchWithRetryAfter", () => {
	const noSleep = vi.fn(async () => undefined);

	it("auto-retries an idempotent GET after a short wait", async () => {
		const fetchImpl = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(rateLimited("2"))
			.mockResolvedValueOnce(new Response("ok", { status: 200 }));
		const onMetric = vi.fn();

		const result = await fetchWithRetryAfter(
			"/api/activity?cursor=secret-ish",
			{},
			{ fetchImpl, sleep: noSleep, now: () => NOW, onMetric },
		);

		expect(result.kind).toBe("response");
		expect(result.attempts).toBe(2);
		expect(noSleep).toHaveBeenCalledWith(2_000, undefined);
		// Metrics carry the pathname only — never the query string.
		expect(onMetric).toHaveBeenCalledWith(
			expect.objectContaining({ path: "/api/activity", autoRetried: true }),
		);
	});

	it("never auto-retries a write, even with a short wait", async () => {
		const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(rateLimited("1"));

		const result = await fetchWithRetryAfter(
			"/api/transactions/send",
			{ method: "POST", headers: { "idempotency-key": "k".repeat(20) } },
			{ fetchImpl, sleep: noSleep, now: () => NOW },
		);

		expect(fetchImpl).toHaveBeenCalledTimes(1);
		expect(result.kind).toBe("rate_limited");
	});

	it("surfaces long waits instead of blocking the UI", async () => {
		const fetchImpl = vi
			.fn<typeof fetch>()
			.mockResolvedValue(rateLimited("120"));

		const result = await fetchWithRetryAfter(
			"/api/activity",
			{},
			{
				fetchImpl,
				sleep: noSleep,
				now: () => NOW,
			},
		);

		expect(fetchImpl).toHaveBeenCalledTimes(1);
		expect(result.kind === "rate_limited" && result.rateLimit.retryAt).toBe(
			NOW + 120_000,
		);
	});

	it("stops after the attempt cap", async () => {
		const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(rateLimited("1"));

		const result = await fetchWithRetryAfter(
			"/api/activity",
			{},
			{
				fetchImpl,
				sleep: noSleep,
				now: () => NOW,
				maxAttempts: 99,
			},
		);

		expect(fetchImpl).toHaveBeenCalledTimes(MAX_ATTEMPTS);
		expect(result.kind).toBe("rate_limited");
		expect(result.attempts).toBe(MAX_ATTEMPTS);
	});
});
