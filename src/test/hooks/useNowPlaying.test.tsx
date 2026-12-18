// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useNowPlaying } from "../../hooks/useNowPlaying";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { fetchTrackById } from "../../utils/data";
import type { ApiTrack, TrackObject } from "../../types/object_types";
import { makeApiTrack, makeTrack } from "../fixtures";

vi.mock("../../utils/data", () => ({
    fetchTrackById: vi.fn(),
}));

const mockFetchTrackById = vi.mocked(fetchTrackById);

function setup(onLoaded = vi.fn()) {
    const utils = renderHook(() => useNowPlaying(onLoaded), { wrapper: SnackbarProvider });
    return { ...utils, onLoaded };
}

async function loadTrack(result: { current: ReturnType<typeof useNowPlaying> }, id: number) {
    await act(async () => {
        await result.current.loadTrack(id);
    });
}

// a fetch that waits until the test settles it, so responses can arrive in any order
function deferFetches() {
    const pending = new Map<number, { resolve: () => void; reject: () => void }>();

    mockFetchTrackById.mockImplementation((id: number) => new Promise<{ data: ApiTrack }>((resolve, reject) => {
        pending.set(id, {
            resolve: () => resolve({ data: makeApiTrack(id) }),
            reject: () => reject(new Error("404")),
        });
    }));

    return async (id: number, outcome: "resolve" | "reject") => {
        await act(async () => {
            pending.get(id)![outcome]();
        });
    };
}

function snackbar() {
    return document.getElementById("snackbar") as HTMLElement;
}

function stored<T>(key: string): T {
    return JSON.parse(localStorage.getItem(key) ?? "null");
}

describe("useNowPlaying", () => {
    beforeEach(() => {
        localStorage.clear();
        mockFetchTrackById.mockReset().mockImplementation(async (id: number) => ({ data: makeApiTrack(id) }));
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    describe("on start", () => {
        it("holds a placeholder track when none is saved", () => {
            const { result } = setup();

            expect(result.current.track).toEqual({
                track_id: -1,
                artwork: "/assets/covers/dusk/placeholder-cover-track.svg",
                title: "Title",
                handle: "Artist",
                url: "",
                duration: 0,
            });
        });

        it("uses the Dawn placeholder cover with the Dawn theme saved", () => {
            localStorage.setItem("user_theme", JSON.stringify("dawn"));
            const { result } = setup();

            expect(result.current.track.artwork).toBe("/assets/covers/dawn/placeholder-cover-track.svg");
        });

        it("restores the saved track", () => {
            const saved: TrackObject = makeTrack(5);
            localStorage.setItem("current_track", JSON.stringify(saved));
            const { result } = setup();

            expect(result.current.track).toEqual(saved);
        });

        it("is not playing, until told it is", () => {
            const { result } = setup();

            expect(result.current.isPlaying).toBe(false);

            act(() => result.current.setIsPlaying(true));

            expect(result.current.isPlaying).toBe(true);
        });
    });

    describe("loading a track", () => {
        it("shows a persistent loading notice while the track loads", async () => {
            vi.useFakeTimers();
            deferFetches();
            const { result } = setup();

            act(() => {
                result.current.loadTrack(2);
            });

            expect(snackbar().textContent).toBe("Loading track...");
            act(() => vi.advanceTimersByTime(60_000));
            expect(snackbar().className).toBe("GlassPanel show");
        });

        it("sets and saves the track, announces it, and passes it to onLoaded", async () => {
            const { result, onLoaded } = setup();

            await loadTrack(result, 2);

            expect(mockFetchTrackById).toHaveBeenCalledWith(2);
            expect(result.current.track.track_id).toBe(2);
            expect(result.current.track.url).toBe("https://example.com/stream/2");
            expect(stored<TrackObject>("current_track").track_id).toBe(2);
            expect(snackbar().textContent).toBe("Now playing:\nTrack 2\nartist2");
            expect(onLoaded).toHaveBeenCalledTimes(1);
            expect(onLoaded).toHaveBeenCalledWith(result.current.track);
        });

        it("keeps the current track and shows an error for 12 seconds when loading fails", async () => {
            vi.useFakeTimers();
            mockFetchTrackById.mockRejectedValue(new Error("404"));
            const { result, onLoaded } = setup();

            await loadTrack(result, 2);

            expect(result.current.track.track_id).toBe(-1);
            expect(onLoaded).not.toHaveBeenCalled();
            expect(snackbar().textContent).toBe("Error loading track!");
            expect(console.error).toHaveBeenCalledWith(new Error("404"));

            act(() => vi.advanceTimersByTime(11_000));
            expect(snackbar().className).toBe("GlassPanel show");
            act(() => vi.advanceTimersByTime(1_500));
            expect(snackbar().className).toBe("GlassPanel");
        });

        it("treats a track without a stream as a failed load", async () => {
            mockFetchTrackById.mockResolvedValue({ data: makeApiTrack(2, { stream: {} }) });
            const { result, onLoaded } = setup();

            await loadTrack(result, 2);

            expect(result.current.track.track_id).toBe(-1);
            expect(onLoaded).not.toHaveBeenCalled();
            expect(snackbar().textContent).toBe("Error loading track!");
        });
    });

    describe("when loads overlap", () => {
        it("keeps the most recently picked track when an older load finishes last", async () => {
            const settle = deferFetches();
            const { result, onLoaded } = setup();

            act(() => {
                result.current.loadTrack(1);
                result.current.loadTrack(2);
            });
            await settle(2, "resolve");
            await settle(1, "resolve");

            expect(result.current.track.track_id).toBe(2);
            expect(snackbar().textContent).toBe("Now playing:\nTrack 2\nartist2");
            expect(onLoaded).toHaveBeenCalledTimes(1);
            expect(onLoaded.mock.calls[0][0].track_id).toBe(2);
        });

        it("shows no error when an older load fails after a newer one succeeds", async () => {
            const settle = deferFetches();
            const { result } = setup();

            act(() => {
                result.current.loadTrack(1);
                result.current.loadTrack(2);
            });
            await settle(2, "resolve");
            await settle(1, "reject");

            expect(result.current.track.track_id).toBe(2);
            expect(snackbar().textContent).toBe("Now playing:\nTrack 2\nartist2");
            expect(console.error).not.toHaveBeenCalled();
        });
    });
});
