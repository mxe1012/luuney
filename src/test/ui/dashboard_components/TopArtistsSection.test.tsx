// @vitest-environment jsdom
import { render, cleanup, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import TopArtistsSection from "../../../ui/dashboard_components/TopArtistsSection";
import { fetchTopArtists } from "../../../utils/data";
import { makeApiUser } from "../../fixtures";
import { makeLibrary, withLibrary } from "../../library";

vi.mock("../../../utils/data", () => ({
    fetchTopArtists: vi.fn(),
}));

const mockFetchTopArtists = vi.mocked(fetchTopArtists);

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("TopArtistsSection", () => {
    beforeEach(() => {
        mockFetchTopArtists.mockReset().mockResolvedValue({ data: [makeApiUser(1)] });
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("shows a skeleton until the top artists load, then lists them", async () => {
        const { container } = render(<TopArtistsSection />, { wrapper: withLibrary(makeLibrary()) });

        expect(container.querySelector(".skeleton-heading")).not.toBeNull();

        await act(async () => {});

        expect(mockFetchTopArtists).toHaveBeenCalledTimes(1);
        expect(container.querySelector(".skeleton-heading")).toBeNull();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Top Artists");
        expect(screen.getByText("Artist 1")).toBeTruthy();
        expect(screen.getByText("3 tracks")).toBeTruthy();
    });

    it("leaves out users without tracks", async () => {
        mockFetchTopArtists.mockResolvedValue({ data: [makeApiUser(1), makeApiUser(2, { track_count: 0 })] });
        render(<TopArtistsSection />, { wrapper: withLibrary(makeLibrary()) });
        await act(async () => {});

        expect(screen.getByText("Artist 1")).toBeTruthy();
        expect(screen.queryByText("Artist 2")).toBeNull();
    });

    it("keeps the skeleton and shows a snackbar for 8 seconds when loading fails", async () => {
        vi.useFakeTimers();
        mockFetchTopArtists.mockRejectedValue(new Error("down"));
        const { container } = render(<TopArtistsSection />, { wrapper: withLibrary(makeLibrary()) });
        await act(async () => {});

        expect(snackbarText()).toBe("Error loading top artists!");
        expect(container.querySelector(".skeleton-heading")).not.toBeNull();

        act(() => vi.advanceTimersByTime(7000));
        expect(document.getElementById("snackbar")?.className).toBe("GlassPanel show");
        act(() => vi.advanceTimersByTime(1500));
        expect(document.getElementById("snackbar")?.className).toBe("GlassPanel");
    });
});
