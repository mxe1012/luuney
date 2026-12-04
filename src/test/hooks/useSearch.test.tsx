// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ChangeEvent } from "react";
import { useSearch } from "../../hooks/useSearch";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { fetchTrackByQuery, fetchTracksByUser, fetchUsers } from "../../utils/data";
import { makeApiTrack, makeApiUser, makeTracks } from "../fixtures";

vi.mock("../../utils/data", () => ({
    fetchTrackByQuery: vi.fn(),
    fetchUsers: vi.fn(),
    fetchTracksByUser: vi.fn(),
}));

const mockFetchTrackByQuery = vi.mocked(fetchTrackByQuery);
const mockFetchUsers = vi.mocked(fetchUsers);
const mockFetchTracksByUser = vi.mocked(fetchTracksByUser);

function setup() {
    return renderHook(() => useSearch(), { wrapper: SnackbarProvider });
}

function inputEvent(value: string) {
    return { target: { value } } as ChangeEvent<HTMLInputElement>;
}

function selectEvent(value: string) {
    return { target: { value } } as ChangeEvent<HTMLSelectElement>;
}

function ids(list: { track_id: number }[]) {
    return list.map((track) => track.track_id);
}

describe("useSearch", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        mockFetchTrackByQuery.mockReset();
        mockFetchUsers.mockReset();
        mockFetchTracksByUser.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("starts on track search with nothing searched", () => {
        const { result } = setup();

        expect(result.current.searchType).toBe("tracks");
        expect(result.current.searchTypes).toEqual(["tracks", "artists"]);
        expect(result.current.trackList).toEqual([]);
        expect(result.current.artistList).toEqual([]);
        expect(result.current.isLoaded).toBe(true);
    });

    describe("onShowTracks", () => {
        it("switches to track search and shows the given tracks in place of any search", async () => {
            mockFetchUsers.mockResolvedValue({ data: [makeApiUser(1)] });
            const { result } = setup();
            act(() => result.current.onHandleSearchType(selectEvent("artists")));
            await act(async () => {
                result.current.onHandleSearchArtists(inputEvent("art"));
                await vi.advanceTimersByTimeAsync(600);
            });
            expect(result.current.artistList).toHaveLength(1);

            act(() => result.current.onShowTracks(makeTracks(3)));

            expect(result.current.searchType).toBe("tracks");
            expect(result.current.searchArtist).toBe("");
            expect(result.current.searchTrack).toBe("");
            expect(result.current.artistList).toEqual([]);
            expect(ids(result.current.trackList)).toEqual([1, 2, 3]);
            expect(result.current.isLoaded).toBe(true);
        });

        it("cancels a search that was still waiting to run", async () => {
            const { result } = setup();

            act(() => {
                result.current.onHandleSearchTracks(inputEvent("pending"));
            });
            act(() => result.current.onShowTracks(makeTracks(2)));
            await act(async () => {
                await vi.advanceTimersByTimeAsync(600);
            });

            expect(mockFetchTrackByQuery).not.toHaveBeenCalled();
            expect(ids(result.current.trackList)).toEqual([1, 2]);
        });
    });

    describe("onHandleFetchTracksByUserId", () => {
        it("shows the artist's playable tracks", async () => {
            mockFetchTracksByUser.mockResolvedValue({ data: [makeApiTrack(5), makeApiTrack(6, { stream: {} })] });
            const { result } = setup();

            await act(async () => {
                await result.current.onHandleFetchTracksByUserId(9);
            });

            expect(mockFetchTracksByUser).toHaveBeenCalledWith(9);
            expect(ids(result.current.trackList)).toEqual([5]);
            expect(result.current.isLoaded).toBe(true);
        });

        it("drops the artist's tracks if a new search starts while they load", async () => {
            let resolveTracks: (value: { data: unknown[] }) => void = () => {};
            mockFetchTracksByUser.mockReturnValue(new Promise((resolve) => { resolveTracks = resolve; }));
            mockFetchTrackByQuery.mockResolvedValue({ data: [makeApiTrack(1)] });
            const { result } = setup();

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.onHandleFetchTracksByUserId(9);
            });
            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("new"));
                await vi.advanceTimersByTimeAsync(600);
            });
            await act(async () => {
                resolveTracks({ data: [makeApiTrack(5)] });
                await pending;
            });

            expect(ids(result.current.trackList)).toEqual([1]);
        });
    });
});
