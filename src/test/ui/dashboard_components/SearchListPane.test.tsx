// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import SearchListPane from "../../../ui/dashboard_components/SearchListPane";
import type { LibraryContextType } from "../../../types/context_types";
import type { ApiTrack } from "../../../types/object_types";
import { makeApiTrack, makeApiUser } from "../../fixtures";
import { makeLibrary, withLibrary } from "../../library";
import { fetchQueryable, fetchUserTracksByID } from "../../../utils/data";

vi.mock("../../../utils/data", () => ({
    fetchQueryable: vi.fn(),
    fetchUserTracksByID: vi.fn(),
}));

const mockFetchQueryable = vi.mocked(fetchQueryable);
const mockFetchUserTracksByID = vi.mocked(fetchUserTracksByID);

const DEBOUNCE_MS = 600;

function setup(overrides: Partial<LibraryContextType> = {}) {
    const library = makeLibrary(overrides);
    const utils = render(<SearchListPane />, { wrapper: withLibrary(library) });
    return { ...utils, props: library };
}

function input() {
    return screen.getByRole("textbox") as HTMLInputElement;
}

function type(value: string) {
    fireEvent.change(input(), { target: { value } });
}

async function flushDebounce() {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    });
}

function isSkeletonShown(container: HTMLElement) {
    return container.querySelector(".skeleton-search-list-button") !== null;
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("SearchListPane", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mockFetchQueryable.mockReset();
        mockFetchUserTracksByID.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    describe("track search", () => {
        it("debounces the request until typing pauses", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [] });
            setup();

            type("l");
            type("lo");
            type("lofi");
            await act(async () => {
                await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1);
            });
            expect(mockFetchQueryable).not.toHaveBeenCalled();

            await act(async () => {
                await vi.advanceTimersByTimeAsync(1);
            });
            expect(mockFetchQueryable).toHaveBeenCalledTimes(1);
            expect(mockFetchQueryable).toHaveBeenCalledWith("tracks", "lofi", "", "relevant");
        });

        it("shows a skeleton while searching and the results afterwards", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(1), makeApiTrack(2)] });
            const { container } = setup();

            type("lofi");
            expect(isSkeletonShown(container)).toBe(true);

            await flushDebounce();

            expect(isSkeletonShown(container)).toBe(false);
            expect(screen.getByText("Track 1")).toBeTruthy();
            expect(screen.getByText("Track 2")).toBeTruthy();
        });

        it("drops tracks without a stream URL and maps artwork / handle", async () => {
            mockFetchQueryable.mockResolvedValue({
                data: [
                    makeApiTrack(1),
                    makeApiTrack(2, { stream: { url: "" } }),
                    makeApiTrack(3, { stream: undefined }),
                    makeApiTrack(4, { artwork: null }),
                ],
            });
            const { container } = setup();

            type("x");
            await flushDebounce();

            expect(screen.getByText("Track 1")).toBeTruthy();
            expect(screen.queryByText("Track 2")).toBeNull();
            expect(screen.queryByText("Track 3")).toBeNull();
            expect(screen.getByText("artist4")).toBeTruthy();

            const images = Array.from(container.querySelectorAll(".ListCover img")).map((i) => i.getAttribute("src"));
            expect(images).toEqual(["https://example.com/art/1.jpg", "/assets/covers/dusk/placeholder-cover-track.svg"]);
        });

        it("does not search for a blank query and clears the skeleton", async () => {
            const { container } = setup();

            type("   ");
            await flushDebounce();

            expect(mockFetchQueryable).not.toHaveBeenCalled();
            expect(isSkeletonShown(container)).toBe(false);
        });

        it("ignores a stale response that arrives after the query changed", async () => {
            let resolveFirst: (value: { data: ApiTrack[] }) => void = () => {};
            mockFetchQueryable
                .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
                .mockResolvedValueOnce({ data: [makeApiTrack(2)] });
            setup();

            type("first");
            await flushDebounce();
            type("second");
            await flushDebounce();

            await act(async () => {
                resolveFirst({ data: [makeApiTrack(1)] });
            });

            expect(screen.getByText("Track 2")).toBeTruthy();
            expect(screen.queryByText("Track 1")).toBeNull();
        });

        it("shows an error snackbar when the search fails", async () => {
            mockFetchQueryable.mockRejectedValue(new Error("boom"));
            const { container } = setup();

            type("lofi");
            await flushDebounce();

            expect(snackbarText()).toBe("Could not search for tracks.");
            expect(isSkeletonShown(container)).toBe(false);
        });

        it("clicking a result plays it", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(7)] });
            const { props } = setup();

            type("x");
            await flushDebounce();
            fireEvent.click(screen.getByText("Track 7").closest("button")!);

            expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 7 }));
        });
    });

    describe("artist search", () => {
        function switchToArtists() {
            fireEvent.change(screen.getByRole("combobox", { name: "Search type" }), { target: { value: "artists" } });
        }

        it("switching type updates the placeholder and shows a snackbar", () => {
            setup();

            switchToArtists();

            expect(input().placeholder).toBe("Search Artists...");
            expect(snackbarText()).toBe("Searching by artists");
        });

        it("searches users and hides artists with no tracks", async () => {
            mockFetchQueryable.mockResolvedValue({
                data: [makeApiUser(1), makeApiUser(2, { track_count: 0 }), makeApiUser(3, { profile_picture: null })],
            });
            const { container } = setup();
            switchToArtists();

            type("dj");
            await flushDebounce();

            expect(mockFetchQueryable).toHaveBeenCalledWith("users", "dj", "", "relevant");
            expect(screen.getByText("Artist 1")).toBeTruthy();
            expect(screen.queryByText("Artist 2")).toBeNull();
            expect(screen.getByText("Artist 3")).toBeTruthy();

            const images = Array.from(container.querySelectorAll(".ListCover img")).map((i) => i.getAttribute("src"));
            expect(images).toContain("/assets/covers/dusk/placeholder-cover-person.svg");
        });

        it("shows an error snackbar when the artist search fails", async () => {
            mockFetchQueryable.mockRejectedValue(new Error("boom"));
            setup();
            switchToArtists();

            type("dj");
            await flushDebounce();

            expect(snackbarText()).toBe("Could not search for artists.");
        });

        it("clicking an artist replaces the list with their tracks", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiUser(5)] });
            mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(50), makeApiTrack(51)] });
            setup();
            switchToArtists();
            type("dj");
            await flushDebounce();

            await act(async () => {
                fireEvent.click(screen.getByText("Artist 5").closest("button")!);
            });

            expect(mockFetchUserTracksByID).toHaveBeenCalledWith(5);
            expect(screen.queryByText("Artist 5")).toBeNull();
            expect(screen.getByText("Track 50")).toBeTruthy();
            expect(screen.getByText("Track 51")).toBeTruthy();
        });

        it("shows an error snackbar when loading an artist's tracks fails", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiUser(5)] });
            mockFetchUserTracksByID.mockRejectedValue(new Error("boom"));
            setup();
            switchToArtists();
            type("dj");
            await flushDebounce();

            await act(async () => {
                fireEvent.click(screen.getByText("Artist 5").closest("button")!);
            });

            expect(snackbarText()).toBe("Could not search for tracks by user.");
        });

        it("switching back to tracks clears artist results", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiUser(1)] });
            setup();
            switchToArtists();
            type("dj");
            await flushDebounce();

            fireEvent.change(screen.getByRole("combobox", { name: "Search type" }), { target: { value: "tracks" } });

            expect(screen.queryByText("Artist 1")).toBeNull();
            expect(input().placeholder).toBe("Search Tracks...");
        });
    });
});
