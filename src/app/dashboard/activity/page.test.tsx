import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import ActivityPage from "./page";

/**
 * Regression tests for ActivityPage (issue #804 / #1291).
 *
 * The page reads `/api/activity` with cursor pagination; authorization is
 * enforced by the API and backend. These tests fail if that behavior is
 * removed or the failure path stops surfacing an error.
 */
describe("ActivityPage", () => {
	const originalFetch = global.fetch;

	afterEach(() => {
		global.fetch = originalFetch;
		vi.restoreAllMocks();
	});

	it("fetches /api/activity with cursor pagination", async () => {
		const fetchMock = vi.fn().mockResolvedValue({
			ok: true,
			json: async () => ({
				items: [
					{
						id: "evt-1",
						action: "login",
						actor: "alice",
						timestamp: "2024-01-01T00:00:00.000Z",
					},
				],
				nextCursor: "cursor-2",
			}),
		});
		global.fetch = fetchMock as unknown as typeof fetch;

		render(<ActivityPage />);

		await waitFor(() => {
			expect(fetchMock).toHaveBeenCalled();
		});

		const [url] = fetchMock.mock.calls[0];
		expect(String(url)).toContain("/api/activity");
		expect(String(url)).toContain("cursor=");

		await waitFor(() => {
			expect(screen.getByText(/login/i)).toBeInTheDocument();
		});
	});

	it("surfaces an error when /api/activity fails", async () => {
		const fetchMock = vi.fn().mockResolvedValue({
			ok: false,
			status: 403,
			json: async () => ({ error: "Forbidden" }),
		});
		global.fetch = fetchMock as unknown as typeof fetch;

		render(<ActivityPage />);

		await waitFor(() => {
			expect(fetchMock).toHaveBeenCalled();
		});

		await waitFor(() => {
			expect(screen.getByText(/forbidden|error|failed/i)).toBeInTheDocument();
		});
	});
});
