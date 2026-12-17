/**
 * Credential presence checks and forwarding for proxy API routes.
 *
 * These routes do not verify credentials themselves — the Mux backend is the
 * source of truth — but they refuse to proxy anonymous requests
 * (deny-by-default) and forward only the credential headers the backend
 * needs. Values are never logged.
 */

export const SESSION_COOKIE_NAME = "mux_session";

function readSessionCookie(request: Request): string | null {
	const header = request.headers.get("cookie");
	if (!header) return null;
	for (const part of header.split(";")) {
		const [name, ...rest] = part.trim().split("=");
		if (name === SESSION_COOKIE_NAME) {
			const value = rest.join("=");
			return value.length > 0 ? value : null;
		}
	}
	return null;
}

export function hasCredential(request: Request): boolean {
	const auth = request.headers.get("authorization");
	if (auth) {
		const [scheme, token] = auth.split(" ");
		return (scheme === "Bearer" || scheme === "ApiKey") && Boolean(token);
	}
	if (request.headers.get("x-api-key")?.trim()) return true;
	return readSessionCookie(request) !== null;
}

/** The credential headers to forward upstream (and nothing else). */
export function forwardCredentialHeaders(
	request: Request,
): Record<string, string> {
	const headers: Record<string, string> = {};
	const auth = request.headers.get("authorization");
	if (auth) headers.authorization = auth;
	const apiKey = request.headers.get("x-api-key");
	if (apiKey) headers["x-api-key"] = apiKey;
	const session = readSessionCookie(request);
	if (session !== null) headers.cookie = `${SESSION_COOKIE_NAME}=${session}`;
	return headers;
}

/** Raw credential material for hashing into a rate-limit key. */
export function credentialFingerprintSource(request: Request): string {
	return (
		request.headers.get("authorization") ??
		request.headers.get("x-api-key") ??
		readSessionCookie(request) ??
		""
	);
}

/**
 * Best-effort client IP for rate-limit keying. Returns the first
 * `x-forwarded-for` entry, then `x-real-ip`, or `null` when neither header is
 * present (e.g. a direct connection to the Next.js server). Callers must
 * handle the `null` case explicitly rather than collapsing onto a shared
 * sentinel — see `callerKey` in `rate-limiter.ts`.
 */
export function clientIp(request: Request): string | null {
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		const first = forwarded.split(",")[0]?.trim();
		if (first) return first;
	}
	const realIp = request.headers.get("x-real-ip")?.trim();
	if (realIp) return realIp;
	return null;
}

/**
 * CSRF guard for cookie-authenticated writes. Requests carrying an explicit
 * Authorization/API-key header are not ambient credentials and pass; a
 * cookie-only request must present an Origin matching this app's origin.
 */
export function isCsrfSafe(request: Request): boolean {
	if (
		request.headers.get("authorization") ||
		request.headers.get("x-api-key")
	) {
		return true;
	}
	const origin = request.headers.get("origin");
	if (!origin) return false;
	try {
		return origin === new URL(request.url).origin;
	} catch {
		return false;
	}
}

if (import.meta.vitest) {
	const { describe, it, expect } = import.meta.vitest;

	const APP_ORIGIN = "https://app.example.com";
	const WRITE_URL = `${APP_ORIGIN}/api/proxy/write`;

	function makeRequest(headers: Record<string, string>): Request {
		return new Request(WRITE_URL, { method: "POST", headers });
	}

	describe("isCsrfSafe", () => {
		it("passes requests carrying an explicit Authorization header", () => {
			expect(
				isCsrfSafe(
					makeRequest({
						authorization: "Bearer token",
						origin: "https://evil.example.com",
					}),
				),
			).toBe(true);
			expect(
				isCsrfSafe(makeRequest({ authorization: "Bearer token" })),
			).toBe(true);
		});

		it("passes requests carrying an explicit API-key header", () => {
			expect(
				isCsrfSafe(
					makeRequest({
						"x-api-key": "key",
						origin: "https://evil.example.com",
					}),
				),
			).toBe(true);
			expect(isCsrfSafe(makeRequest({ "x-api-key": "key" }))).toBe(true);
		});

		it("passes a cookie-only request with a matching Origin", () => {
			expect(
				isCsrfSafe(
					makeRequest({
						cookie: `${SESSION_COOKIE_NAME}=abc`,
						origin: APP_ORIGIN,
					}),
				),
			).toBe(true);
		});

		it("rejects a cookie-only request with a missing Origin", () => {
			expect(
				isCsrfSafe(makeRequest({ cookie: `${SESSION_COOKIE_NAME}=abc` })),
			).toBe(false);
		});

		it("rejects a cookie-only request with a mismatched Origin", () => {
			expect(
				isCsrfSafe(
					makeRequest({
						cookie: `${SESSION_COOKIE_NAME}=abc`,
						origin: "https://evil.example.com",
					}),
				),
			).toBe(false);
		});
	});

	describe("forwardCredentialHeaders", () => {
		it("forwards only the credential headers and nothing else", () => {
			const headers = forwardCredentialHeaders(
				makeRequest({
					authorization: "Bearer token",
					"x-api-key": "key",
					cookie: `${SESSION_COOKIE_NAME}=abc`,
					origin: "https://evil.example.com",
					"x-forwarded-for": "203.0.113.7",
					"content-type": "application/json",
				}),
			);
			expect(headers).toEqual({
				authorization: "Bearer token",
				"x-api-key": "key",
				cookie: `${SESSION_COOKIE_NAME}=abc`,
			});
		});

		it("forwards a session cookie without unrelated cookies", () => {
			const headers = forwardCredentialHeaders(
				makeRequest({
					cookie: `theme=dark; ${SESSION_COOKIE_NAME}=abc; other=1`,
				}),
			);
			expect(headers).toEqual({ cookie: `${SESSION_COOKIE_NAME}=abc` });
		});

		it("forwards nothing when no credential is present", () => {
			expect(
				forwardCredentialHeaders(
					makeRequest({
						origin: APP_ORIGIN,
						"x-forwarded-for": "203.0.113.7",
					}),
				),
			).toEqual({});
		});

		it("omits an empty session cookie value", () => {
			expect(
				forwardCredentialHeaders(
					makeRequest({ cookie: `${SESSION_COOKIE_NAME}=` }),
				),
			).toEqual({});
		});
	});

	describe("credentialFingerprintSource", () => {
		it("returns the raw Authorization header when present", () => {
			expect(
				credentialFingerprintSource(
					makeRequest({ authorization: "Bearer token" }),
				),
			).toBe("Bearer token");
		});

		it("falls back to the raw x-api-key header", () => {
			expect(
				credentialFingerprintSource(makeRequest({ "x-api-key": "key" })),
			).toBe("key");
		});

		it("falls back to the raw session cookie value", () => {
			expect(
				credentialFingerprintSource(
					makeRequest({
						cookie: `theme=dark; ${SESSION_COOKIE_NAME}=abc; other=1`,
					}),
				),
			).toBe("abc");
		});

		it("prefers Authorization over x-api-key and session cookie", () => {
			expect(
				credentialFingerprintSource(
					makeRequest({
						authorization: "Bearer token",
						"x-api-key": "key",
						cookie: `${SESSION_COOKIE_NAME}=abc`,
					}),
				),
			).toBe("Bearer token");
		});

		it("returns an empty string when no credential is present", () => {
			expect(
				credentialFingerprintSource(
					makeRequest({ origin: APP_ORIGIN }),
				),
			).toBe("");
		});
	});

	describe("clientIp", () => {
		it("returns the first x-forwarded-for entry when present", () => {
			expect(
				clientIp(
					makeRequest({
						"x-forwarded-for": "203.0.113.7, 198.51.100.1",
						"x-real-ip": "192.0.2.9",
					}),
				),
			).toBe("203.0.113.7");
		});

		it("falls back to x-real-ip when x-forwarded-for is absent", () => {
			expect(
				clientIp(makeRequest({ "x-real-ip": "192.0.2.9" })),
			).toBe("192.0.2.9");
		});

		it("returns null when neither header is present", () => {
			expect(clientIp(makeRequest({ origin: APP_ORIGIN }))).toBeNull();
		});
	});
}
