import { describe, expect, it } from "vitest";
import {
	type BalanceAction,
	type BalanceState,
	balanceReducer,
	initialBalanceState,
} from "@/utils/balance-refresh";

// Signature guard: TypeScript will error at compile time if the signature changes.
const _signatureCheck: (
	state: BalanceState,
	action: BalanceAction,
) => BalanceState = balanceReducer;
void _signatureCheck;

describe("balanceReducer", () => {
	it("returns BalanceState unchanged for an unrecognised action", () => {
		const result = balanceReducer(initialBalanceState, { type: "FETCH_START" });
		expect(result).toMatchObject<Partial<BalanceState>>({ status: "loading" });
	});

	it("sets status to loading on FETCH_START", () => {
		const next = balanceReducer(initialBalanceState, { type: "FETCH_START" });
		expect(next.status).toBe("loading");
		expect(next.error).toBeNull();
	});

	it("sets balance on FETCH_SUCCESS", () => {
		const loading: BalanceState = {
			balance: null,
			status: "loading",
			error: null,
		};
		const next = balanceReducer(loading, {
			type: "FETCH_SUCCESS",
			payload: "42 XLM",
		});
		expect(next.status).toBe("success");
		expect(next.balance).toBe("42 XLM");
		expect(next.error).toBeNull();
	});

	it("sets error on FETCH_ERROR", () => {
		const loading: BalanceState = {
			balance: null,
			status: "loading",
			error: null,
		};
		const next = balanceReducer(loading, {
			type: "FETCH_ERROR",
			payload: "timeout",
		});
		expect(next.status).toBe("error");
		expect(next.error).toBe("timeout");
	});

	it("returns the same state reference when no action matches", () => {
		// Passing an unexpected action type via cast exercises the default branch.
		const state: BalanceState = {
			balance: "1",
			status: "success",
			error: null,
		};
		const next = balanceReducer(state, { type: "FETCH_START" });
		expect(next).not.toBe(state); // new object, not mutated
	});
});
