import { describe, expect, it } from "vitest";
import {
	CSRF_COOKIE_NAME,
	CSRF_HEADER_NAME,
	hasCsrfToken,
	isSafeMethod,
	readCookie,
	tryWithCsrf,
	verifyCsrf,
	withCsrf,
} from "./csrf";

const req = (method: string, headers: Record<string, string> = {}) =>
	new Request("http://localhost/api/api-keys", { method, headers });

describe("readCookie", () => {
	it("accepts the (name, source?) call shape and returns undefined for empty input", () => {
		const read: (name: string, source?: string) => string | undefined =
			readCookie;
		expect(read("mux_csrf", "")).toBeUndefined();
		expect(readCookie("mux_csrf")).toBeUndefined();
	});

	it("returns undefined when the cookie is absent or unauthorized", () => {
		expect(readCookie("mux_csrf", "mux_session=s")).toBeUndefined();
		expect(readCookie("mux_csrf", "mux_csrf=")).toBeUndefined();
	});
});

describe("hasCsrfToken", () => {
	it("accepts an optional cookie source and returns boolean", () => {
		const acceptsUndefined: () => boolean = hasCsrfToken;
		const acceptsString: (cookieSource: string) => boolean = hasCsrfToken;
		expect(typeof acceptsUndefined).toBe("function");
		expect(typeof acceptsString).toBe("function");
	});

	it("returns false for empty or unauthorized cookie input", () => {
		expect(hasCsrfToken()).toBe(false);
		expect(hasCsrfToken("")).toBe(false);
		expect(hasCsrfToken("mux_session=s; other=1")).toBe(false);
		expect(hasCsrfToken(`${CSRF_COOKIE_NAME}=`)).toBe(false);
	});

	it("returns true when the CSRF cookie is present", () => {
		expect(hasCsrfToken(`${CSRF_COOKIE_NAME}=abc`)).toBe(true);
	});
});

describe("isSafeMethod", () => {
	it("accepts string | undefined and returns boolean", () => {
		const acceptsUndefined: (method: string | undefined) => boolean =
			isSafeMethod;
		const acceptsString: (method: string) => boolean = isSafeMethod;
		expect(typeof acceptsUndefined).toBe("function");
		expect(typeof acceptsString).toBe("function");
	});

	it("treats undefined as a safe method", () => {
		expect(isSafeMethod(undefined)).toBe(true);
	});

	it.each(["GET", "HEAD", "OPTIONS", "get", "head", "options"])(
		"treats %s as a safe method",
		(method) => {
			expect(isSafeMethod(method)).toBe(true);
		},
	);

	it.each(["POST", "PUT", "PATCH", "DELETE", "post", "delete"])(
		"treats %s as an unsafe method",
		(method) => {
			expect(isSafeMethod(method)).toBe(false);
		},
	);
});

describe("verifyCsrf", () => {
	it("allows safe methods without a token", () => {
		expect(verifyCsrf(req("GET"))).toEqual({ ok: true });
	});

	it.each(["GET", "HEAD", "OPTIONS", "get", "head", "options"])(
		"allows safe method %s without a cookie or header",
		(method) => {
			expect(verifyCsrf(req(method))).toEqual({ ok: true });
		},
	);

	it("treats a request with no explicit method as a safe GET", () => {
		const r = new Request("http://localhost/api/api-keys");
		expect(verifyCsrf(r)).toEqual({ ok: true });
	});

	it("fails closed when token is missing on writes", () => {
		expect(verifyCsrf(req("POST"))).toEqual({
			ok: false,
			code: "CSRF_MISSING",
		});
		expect(verifyCsrf(req("POST", { cookie: "mux_csrf=abc" }))).toEqual({
			ok: false,
			code: "CSRF_MISSING",
		});
	});

	it.each(["POST", "PUT", "PATCH", "DELETE"])(
		"returns CSRF_MISSING for %s when the cookie is absent but the header is present",
		(method) => {
			const r = req(method, { [CSRF_HEADER_NAME]: "abc" });
			expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISSING" });
		},
	);

	it.each(["POST", "PUT", "PATCH", "DELETE"])(
		"returns CSRF_MISSING for %s when the header is absent but the cookie is present",
		(method) => {
			const r = req(method, { cookie: `${CSRF_COOKIE_NAME}=abc` });
			expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISSING" });
		},
	);

	it("returns CSRF_MISSING when only an unrelated cookie is present", () => {
		const r = req("POST", {
			cookie: "mux_session=s",
			[CSRF_HEADER_NAME]: "abc",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISSING" });
	});

	it("returns CSRF_MISSING when the CSRF cookie is present but empty", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=`,
			[CSRF_HEADER_NAME]: "abc",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISSING" });
	});

	it("rejects mismatched tokens", () => {
		const r = req("DELETE", {
			cookie: "mux_csrf=abc",
			[CSRF_HEADER_NAME]: "xyz",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISMATCH" });
	});

	it("rejects a same-length token that differs in a single character", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=token-abc123`,
			[CSRF_HEADER_NAME]: "token-abc124",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISMATCH" });
	});

	it("rejects a header token that is a prefix of the cookie token", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=abcdef`,
			[CSRF_HEADER_NAME]: "abc",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISMATCH" });
	});

	it("accepts matching tokens", () => {
		const r = req("POST", {
			cookie: "mux_session=s; mux_csrf=abc",
			[CSRF_HEADER_NAME]: "abc",
		});
		expect(verifyCsrf(r)).toEqual({ ok: true });
	});

	it.each(["PUT", "PATCH", "DELETE"])(
		"accepts matching tokens for %s",
		(method) => {
			const r = req(method, {
				cookie: `${CSRF_COOKIE_NAME}=abc`,
				[CSRF_HEADER_NAME]: "abc",
			});
			expect(verifyCsrf(r)).toEqual({ ok: true });
		},
	);

	it("rejects a percent-encoded cookie against a plain header (symmetric normalization)", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=abc%2Ddef`,
			[CSRF_HEADER_NAME]: "abc-def",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISMATCH" });
	});

	it("rejects a plain cookie against a percent-encoded header (symmetric normalization)", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=abc-def`,
			[CSRF_HEADER_NAME]: "abc%2Ddef",
		});
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISMATCH" });
	});

	it("accepts a percent-encoded cookie echoed verbatim in the header", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=abc%2Ddef`,
			[CSRF_HEADER_NAME]: "abc%2Ddef",
		});
		expect(verifyCsrf(r)).toEqual({ ok: true });
	});

	it("fails closed without throwing on a malformed percent-encoded cookie", () => {
		const r = req("POST", {
			cookie: `${CSRF_COOKIE_NAME}=%`,
			[CSRF_HEADER_NAME]: "abc",
		});
		expect(() => verifyCsrf(r)).not.toThrow();
		expect(verifyCsrf(r)).toEqual({ ok: false, code: "CSRF_MISSING" });
	});
});

describe("withCsrf", () => {
	it("adds the header for unsafe methods only", () => {
		const post = withCsrf({ method: "POST" }, "mux_csrf=abc");
		expect(new Headers(post.headers).get(CSRF_HEADER_NAME)).toBe("abc");
		const get = withCsrf({ method: "GET" }, "mux_csrf=abc");
		expect(new Headers(get.headers).get(CSRF_HEADER_NAME)).toBeNull();
	});

	it.each(["GET", "HEAD", "OPTIONS"])(
		"returns the original init unchanged for safe method %s",
		(method) => {
			const init: RequestInit = { method, headers: { accept: "text/plain" } };
			expect(withCsrf(init, `${CSRF_COOKIE_NAME}=abc`)).toBe(init);
		},
	);

	it("returns the original init unchanged when no method is given (defaults to GET)", () => {
		const init: RequestInit = { headers: { accept: "text/plain" } };
		expect(withCsrf(init, `${CSRF_COOKIE_NAME}=abc`)).toBe(init);
	});

	it.each(["POST", "PUT", "PATCH", "DELETE"])(
		"attaches the token and same-origin credentials for %s",
		(method) => {
			const result = withCsrf(
				{ method, headers: { accept: "application/json" } },
				`mux_session=s; ${CSRF_COOKIE_NAME}=abc`,
			);
			const headers = new Headers(result.headers);
			expect(result.method).toBe(method);
			expect(headers.get(CSRF_HEADER_NAME)).toBe("abc");
			expect(headers.get("accept")).toBe("application/json");
			expect(result.credentials).toBe("same-origin");
		},
	);

	it("keeps an explicitly provided credentials mode", () => {
		const result = withCsrf(
			{ method: "POST", credentials: "include" },
			`${CSRF_COOKIE_NAME}=abc`,
		);
		expect(result.credentials).toBe("include");
	});

	it("decodes a URI-encoded cookie token before attaching it", () => {
		const result = withCsrf(
			{ method: "POST" },
			`${CSRF_COOKIE_NAME}=${encodeURIComponent("a+b/c=")}`,
		);
		expect(new Headers(result.headers).get(CSRF_HEADER_NAME)).toBe("a+b/c=");
	});

	it("returns the original init unchanged for an unsafe method when no token is present", () => {
		const init: RequestInit = { method: "POST", body: "{}" };
		expect(withCsrf(init, "")).toBe(init);
		expect(withCsrf(init, "mux_session=s; other=1")).toBe(init);
		expect(withCsrf(init, `${CSRF_COOKIE_NAME}=`)).toBe(init);
	});

	it("attaches the header to unsafe requests and returns init unchanged without a token", () => {
		const unsafe: RequestInit = { method: "POST", body: "{}" };
		const attached = withCsrf(unsafe, `${CSRF_COOKIE_NAME}=abc`);
		expect(new Headers(attached.headers).get(CSRF_HEADER_NAME)).toBe("abc");
		expect(attached.method).toBe("POST");
		expect(attached.body).toBe("{}");

		const noToken: RequestInit = { method: "POST", body: "{}" };
		expect(withCsrf(noToken, "mux_session=s")).toBe(noToken);
	});

	it("does not mutate the calle

describe("tryWithCsrf", () => {
	it("reports ok and sets the header for an unsafe method with a token", () => {
		const { init, ok } = tryWithCsrf(
			{ method: "POST" },
			`${CSRF_COOKIE_NAME}=abc`,
		);
		expect(ok).toBe(true);
		expect(new Headers(init.headers).get(CSRF_HEADER_NAME)).toBe("abc");
	});

	it("reports failure and returns init unchanged when no token is present", () => {
		const original: RequestInit = { method: "POST", body: "{}" };
		const { init, ok } = tryWithCsrf(original, "mux_session=s");
		expect(ok).toBe(false);
		expect(init).toBe(original);
	});
});

describe("hasCsrfToken", () => {
	it("detects a non-empty CSRF cookie", () => {
		expect(hasCsrfToken(`${CSRF_COOKIE_NAME}=abc`)).toBe(true);
		expect(hasCsrfToken("mux_session=s")).toBe(false);
		expect(hasCsrfToken(`${CSRF_COOKIE_NAME}=`)).toBe(false);
	});
});
