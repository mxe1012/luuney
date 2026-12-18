// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import TrendingSection from "../../../ui/dashboard_components/TrendingSection";
import { fetchTrackFeed } from "../../../utils/data";
import { makeApiTrack } from "../../fixtures";
import { makeLibrary, withLibrary } from "../../library";

vi.mock("../../../utils/data", () => ({
    fetchTrackFeed: vi.fn(),
}));

const mockFetchTrackFeed = vi.mocked(fetchTrackFeed);

async function setup() {
    const utils = render(<TrendingSection />, { wrapper: withLibrary(makeLibrary()) });
    await act(async () => {});
    return utils;
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("TrendingSection", () => {
    beforeEach(() => {
        mockFetchTrackFeed.mockReset().mockResolvedValue({ data: [makeApiTrack(1), makeApiTrack(2)] });
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("shows a skeleton until the trending tracks load", async () => {
        const { container } = render(<TrendingSection />, { wrapper: withLibrary(makeLibrary()) });

        expect(container.querySelector(".skeleton-heading")).not.toBeNull();

        await act(async () => {});

        expect(container.querySelector(".skeleton-heading")).toBeNull();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Trending Tracks");
        expect(screen.getByText("Track 1")).toBeTruthy();
        expect(screen.getByText("Track 2")).toBeTruthy();
    });

    it("loads this week's trending tracks across all genres on mount", async () => {
        await setup();

        expect(mockFetchTrackFeed).toHaveBeenCalledTimes(1);
        expect(mockFetchTrackFeed).toHaveBeenCalledWith("trending", "", "week");
    });

    it("leaves out tracks without a stream URL and defaults missing artwork", async () => {
        mockFetchTrackFeed.mockResolvedValue({
            data: [makeApiTrack(1, { artwork: null }), makeApiTrack(2, { stream: {} })],
        });
        const { container } = await setup();

        expect(screen.getByText("Track 1")).toBeTruthy();
        expect(screen.queryByText("Track 2")).toBeNull();
        expect(container.querySelector(".ListCover img")?.getAttribute("src")).toBe(
            "/assets/covers/dusk/placeholder-cover-track.svg",
        );
    });

    it("reloads with the chosen time and genre", async () => {
        await setup();

        mockFetchTrackFeed.mockResolvedValue({ data: [makeApiTrack(3)] });
        await act(async () => {
            fireEvent.change(screen.getByRole("combobox", { name: "Time filter" }), { target: { value: "month" } });
        });
        expect(mockFetchTrackFeed).toHaveBeenLastCalledWith("trending", "", "month");

        await act(async () => {
            fireEvent.change(screen.getByRole("combobox", { name: "Genre filter" }), { target: { value: "Rock" } });
        });
        expect(mockFetchTrackFeed).toHaveBeenLastCalledWith("trending", "Rock", "month");

        expect(screen.getByText("Track 3")).toBeTruthy();
        expect(screen.queryByText("Track 1")).toBeNull();
        expect((screen.getByRole("combobox", { name: "Time filter" }) as HTMLSelectElement).value).toBe("month");
        expect((screen.getByRole("combobox", { name: "Genre filter" }) as HTMLSelectElement).value).toBe("Rock");
    });

    it("keeps the pane and its filters in view and shows a snackbar when loading fails", async () => {
        mockFetchTrackFeed.mockRejectedValue(new Error("down"));
        const { container } = await setup();

        expect(snackbarText()).toBe("Failed to fetch trending tracks.");
        expect(container.querySelector(".skeleton-heading")).toBeNull();
        expect(screen.getByRole("combobox", { name: "Time filter" })).toBeTruthy();
        expect(screen.getByRole("combobox", { name: "Genre filter" })).toBeTruthy();
    });
});
