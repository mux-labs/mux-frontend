import { describe, expect, it } from "vitest";
import {
	type CreateWalletErrorView,
	mapCreateWalletError,
} from "@/utils/create-wallet-error-map";

// Signature guard: TypeScript will error at compile time if the signature changes.
const _signatureCheck: (body: unknown) => CreateWalletErrorView =
	mapCreateWalletError;
void _signatureCheck;

describe("mapCreateWalletError", () => {
	it("returns a CreateWalletErrorView for a known error code", () => {
		const result = mapCreateWalletError({ code: "DUPLICATE_ADDRESS" });
		expect(result).toMatchObject<CreateWalletErrorView>({
			code: "DUPLICATE_ADDRESS",
			message: expect.any(String),
		});
	});

	it("returns a fallback view for null input", () => {
		const result = mapCreateWalletError(null);
		expect(result).toMatchObject<CreateWalletErrorView>({
			code: expect.any(String),
			message: expect.any(String),
		});
	});

	it("returns a fallback view for a string input", () => {
		const result = mapCreateWalletError("unexpected");
		expect(result).toMatchObject<CreateWalletErrorView>({
			code: expect.any(String),
			message: expect.any(String),
		});
	});

	it("returns a view for an unknown code", () => {
		const result = mapCreateWalletError({ code: "SOME_NEW_ERROR" });
		expect(result.code).toBe("SOME_NEW_ERROR");
		expect(typeof result.message).toBe("string");
	});

	it("accepts any unknown body without throwing", () => {
		expect(() => mapCreateWalletError(42)).not.toThrow();
		expect(() => mapCreateWalletError(undefined)).not.toThrow();
		expect(() => mapCreateWalletError({})).not.toThrow();
	});
});
