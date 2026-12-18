// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import LatestSection from "../../../ui/dashboard_components/LatestSection";
import { fetchTrackFeed } from "../../../utils/data";
import { makeApiTrack } from "../../fixtures";
import { makeLibrary, withLibrary } from "../../library";

vi.mock("../../../utils/data", () => ({
    fetchTrackFeed: vi.fn(),
}));

const mockFetchTrackFeed = vi.mocked(fetchTrackFeed);

async function setup() {
    const utils = render(<LatestSection />, { wrapper: withLibrary(makeLibrary()) });
    await act(async () => {});
    return utils;
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("LatestSection", () => {
    beforeEach(() => {
        mockFetchTrackFeed.mockReset().mockResolvedValue({ data: [makeApiTrack(3)] });
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("shows a skeleton until the latest tracks load", async () => {
        const { container } = render(<LatestSection />, { wrapper: withLibrary(makeLibrary()) });

        expect(container.querySelector(".skeleton-heading")).not.toBeNull();

        await act(async () => {});

        expect(container.querySelector(".skeleton-heading")).toBeNull();
        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Latest Tracks");
        expect(screen.getByText("Track 3")).toBeTruthy();
    });

    it("loads the latest tracks across all genres on mount, with only a genre filter", async () => {
        await setup();

        expect(mockFetchTrackFeed).toHaveBeenCalledTimes(1);
        expect(mockFetchTrackFeed).toHaveBeenCalledWith("latest", "");
        expect(screen.getByRole("combobox", { name: "Genre filter" })).toBeTruthy();
        expect(screen.queryByRole("combobox", { name: "Time filter" })).toBeNull();
    });

    it("reloads with the chosen genre", async () => {
        await setup();

        mockFetchTrackFeed.mockResolvedValue({ data: [makeApiTrack(4)] });
        await act(async () => {
            fireEvent.change(screen.getByRole("combobox", { name: "Genre filter" }), { target: { value: "House" } });
        });

        expect(mockFetchTrackFeed).toHaveBeenLastCalledWith("latest", "House");
        expect(screen.getByText("Track 4")).toBeTruthy();
        expect(screen.queryByText("Track 3")).toBeNull();
    });

    it("keeps the pane in view and shows a snackbar when loading fails", async () => {
        mockFetchTrackFeed.mockRejectedValue(new Error("down"));
        const { container } = await setup();

        expect(snackbarText()).toBe("Failed to fetch latest tracks.");
        expect(container.querySelector(".skeleton-heading")).toBeNull();
        expect(screen.getByRole("combobox", { name: "Genre filter" })).toBeTruthy();
    });
});
