/**
 * Signature-lock tests for `isCreateWalletErrorCode` in
 * src/utils/create-wallet-error-map.ts
 * Issue: #1366
 *
 * The wallets route module is excluded from the Vitest transform boundary,
 * so we mock it here with the same shape it has in staging.
 */
import { describe, expect, it, vi } from "vitest";

// Mock the route import before the module under test is loaded.
vi.mock("@/app/api/wallets/route", () => {
	const OnboardingErrorCode = {
		UNAUTHORIZED: "ONBOARDING_UNAUTHORIZED",
		FORBIDDEN: "ONBOARDING_FORBIDDEN",
		INVALID_REQUEST: "ONBOARDING_INVALID_REQUEST",
		INVALID_NETWORK: "ONBOARDING_INVALID_NETWORK",
		NETWORK_DISABLED: "ONBOARDING_NETWORK_DISABLED",
		IDEMPOTENCY_CONFLICT: "ONBOARDING_IDEMPOTENCY_CONFLICT",
		UPSTREAM_UNAVAILABLE: "ONBOARDING_UPSTREAM_UNAVAILABLE",
		INTERNAL: "ONBOARDING_INTERNAL",
	} as const;
	return { OnboardingErrorCode };
});

const { isCreateWalletErrorCode } = await import("../create-wallet-error-map");

const KNOWN_CODES = [
	"ONBOARDING_UNAUTHORIZED",
	"ONBOARDING_FORBIDDEN",
	"ONBOARDING_INVALID_REQUEST",
	"ONBOARDING_INVALID_NETWORK",
	"ONBOARDING_NETWORK_DISABLED",
	"ONBOARDING_IDEMPOTENCY_CONFLICT",
	"ONBOARDING_UPSTREAM_UNAVAILABLE",
	"ONBOARDING_INTERNAL",
] as const;

describe("isCreateWalletErrorCode — signature lock (#1366)", () => {
	it("accepts a single unknown argument and returns a boolean", () => {
		expect(typeof isCreateWalletErrorCode("ONBOARDING_UNAUTHORIZED")).toBe(
			"boolean",
		);
	});

	it("returns true for every known OnboardingErrorCodeValue", () => {
		for (const code of KNOWN_CODES) {
			expect(isCreateWalletErrorCode(code)).toBe(true);
		}
	});

	it("returns false for an unrecognised string", () => {
		expect(isCreateWalletErrorCode("NOT_A_REAL_CODE")).toBe(false);
	});

	it("returns false for non-string inputs", () => {
		expect(isCreateWalletErrorCode(null)).toBe(false);
		expect(isCreateWalletErrorCode(42)).toBe(false);
		expect(isCreateWalletErrorCode(undefined)).toBe(false);
		expect(isCreateWalletErrorCode({})).toBe(false);
	});
});
