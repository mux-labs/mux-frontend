export type BalanceStatus = "idle" | "loading" | "success" | "error";

export interface BalanceState {
	balance: string | null;
	status: BalanceStatus;
	error: string | null;
}

export type BalanceAction =
	| { type: "FETCH_START" }
	| { type: "FETCH_SUCCESS"; payload: string }
	| { type: "FETCH_ERROR"; payload: string };

export const initialBalanceState: BalanceState = {
	balance: null,
	status: "idle",
	error: null,
};

export function balanceReducer(
	state: BalanceState,
	action: BalanceAction,
): BalanceState {
	switch (action.type) {
		case "FETCH_START":
			return { ...state, status: "loading", error: null };
		case "FETCH_SUCCESS":
			return {
				...state,
				status: "success",
				balance: action.payload,
				error: null,
			};
		case "FETCH_ERROR":
			return { ...state, status: "error", error: action.payload };
		default:
			return state;
	}
}
