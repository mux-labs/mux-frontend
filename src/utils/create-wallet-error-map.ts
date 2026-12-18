export interface CreateWalletErrorView {
	code: string;
	message: string;
}

const ERROR_MAP: Record<string, CreateWalletErrorView> = {
	DUPLICATE_ADDRESS: {
		code: "DUPLICATE_ADDRESS",
		message: "A wallet with this address already exists.",
	},
	INVALID_NETWORK: {
		code: "INVALID_NETWORK",
		message: "The specified network is not supported.",
	},
	QUOTA_EXCEEDED: {
		code: "QUOTA_EXCEEDED",
		message: "You have reached the maximum number of wallets.",
	},
};

const FALLBACK: CreateWalletErrorView = {
	code: "UNKNOWN_ERROR",
	message: "An unexpected error occurred. Please try again.",
};

export function mapCreateWalletError(body: unknown): CreateWalletErrorView {
	if (
		body !== null &&
		typeof body === "object" &&
		"code" in body &&
		typeof (body as Record<string, unknown>).code === "string"
	) {
		const code = (body as Record<string, string>).code;
		return ERROR_MAP[code] ?? { code, message: "An error occurred." };
	}
	return FALLBACK;
}
