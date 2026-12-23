// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ChangeEvent } from "react";
import { useSearch } from "../../hooks/useSearch";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { LibraryContext } from "../../hooks/LibraryContext";
import { fetchQueryable, fetchUserTracksByID, fetchUserTracksByHandle } from "../../utils/data";
import type { ApiTrack } from "../../types/object_types";
import type { ChildrenProps } from "../../types/prop_types";
import { makeApiTrack, makeApiUser, makeArtist, makeTrack, makeTracks } from "../fixtures";
import { makeLibrary } from "../library";

vi.mock("../../utils/data", () => ({
    fetchQueryable: vi.fn(),
    fetchUserTracksByID: vi.fn(),
    fetchUserTracksByHandle: vi.fn(),
}));

const mockFetchQueryable = vi.mocked(fetchQueryable);
const mockFetchUserTracksByID = vi.mocked(fetchUserTracksByID);
const mockFetchUserTracksByHandle = vi.mocked(fetchUserTracksByHandle);

// useSearch plays an artist's tracks through the library, so it is given one, the way Dashboard does
function setup(library = makeLibrary()) {
    function wrapper({ children }: ChildrenProps) {
        return (
            <SnackbarProvider>
                <LibraryContext value={library}>{children}</LibraryContext>
            </SnackbarProvider>
        );
    }
    return renderHook(() => useSearch(), { wrapper });
}

// a fetch that waits until the test resolves it, to control when a response arrives
function deferred() {
    let resolve: (value: { data: ApiTrack[] }) => void = () => {};
    const promise = new Promise<{ data: ApiTrack[] }>((r) => { resolve = r; });
    return { promise, resolve };
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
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
        mockFetchQueryable.mockReset();
        mockFetchUserTracksByID.mockReset();
        mockFetchUserTracksByHandle.mockReset();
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
            mockFetchQueryable.mockResolvedValue({ data: [makeApiUser(1)] });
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

            expect(mockFetchQueryable).not.toHaveBeenCalled();
            expect(ids(result.current.trackList)).toEqual([1, 2]);
        });
    });

    describe("onHandleFetchTracksByUserId", () => {
        it("shows the artist's playable tracks", async () => {
            mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(5), makeApiTrack(6, { stream: {} })] });
            const { result } = setup();

            await act(async () => {
                await result.current.onHandleFetchTracksByUserId(9);
            });

            expect(mockFetchUserTracksByID).toHaveBeenCalledWith(9);
            expect(ids(result.current.trackList)).toEqual([5]);
            expect(result.current.isLoaded).toBe(true);
        });

        it("drops the artist's tracks if a new search starts while they load", async () => {
            let resolveTracks: (value: { data: ApiTrack[] }) => void = () => {};
            mockFetchUserTracksByID.mockReturnValue(new Promise((resolve) => { resolveTracks = resolve; }));
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(1)] });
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

    describe("onHandlePlayArtist", () => {
        it("plays the artist's first track, queues the rest and shows them", async () => {
            mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(1), makeApiTrack(2)] });
            const library = makeLibrary();
            const { result } = setup(library);

            await act(() => result.current.onHandlePlayArtist(makeArtist(9)));

            expect(library.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 1 }));
            expect(ids(vi.mocked(library.onSetTrackQueue).mock.calls[0][0])).toEqual([1, 2]);
            expect(ids(result.current.trackList)).toEqual([1, 2]);
        });

        it("drops the artist's tracks if a new search starts while they load", async () => {
            const artistTracks = deferred();
            mockFetchUserTracksByID.mockReturnValue(artistTracks.promise);
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(1)] });
            const library = makeLibrary();
            const { result } = setup(library);

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.onHandlePlayArtist(makeArtist(9));
            });
            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("new"));
                await vi.advanceTimersByTimeAsync(600);
            });
            await act(async () => {
                artistTracks.resolve({ data: [makeApiTrack(5)] });
                await pending;
            });

            expect(ids(result.current.trackList)).toEqual([1]);
            expect(result.current.searchTrack).toBe("new");
            expect(library.onHandleFetch).not.toHaveBeenCalled();
        });

        it("keeps the newer artist's tracks when an older artist's arrive later", async () => {
            const firstArtist = deferred();
            mockFetchUserTracksByID.mockReturnValueOnce(firstArtist.promise).mockResolvedValueOnce({ data: [makeApiTrack(2)] });
            const library = makeLibrary();
            const { result } = setup(library);

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.onHandlePlayArtist(makeArtist(8));
            });
            await act(() => result.current.onHandlePlayArtist(makeArtist(9)));
            await act(async () => {
                firstArtist.resolve({ data: [makeApiTrack(1)] });
                await pending;
            });

            expect(ids(result.current.trackList)).toEqual([2]);
            expect(library.onHandleFetch).toHaveBeenCalledTimes(1);
            expect(library.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 2 }));
        });

        it("doesn't show an error for an artist that failed after a newer search started", async () => {
            let rejectTracks: (e: Error) => void = () => {};
            mockFetchUserTracksByID.mockReturnValue(new Promise((_, reject) => { rejectTracks = reject; }));
            const { result } = setup();

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.onHandlePlayArtist(makeArtist(9));
            });
            act(() => {
                result.current.onHandleSearchTracks(inputEvent("new"));
            });
            await act(async () => {
                rejectTracks(new Error("offline"));
                await pending;
            });

            expect(snackbarText()).not.toBe("Could not load tracks by artist.");
        });
    });

    describe("onHandleSearchArtistTracksByHandle", () => {
        it("shows the playing track's artist's tracks", async () => {
            mockFetchUserTracksByHandle.mockResolvedValue({ data: [makeApiTrack(1), makeApiTrack(2)] });
            const { result } = setup();

            await act(() => result.current.onHandleSearchArtistTracksByHandle(makeTrack(7, { handle: "luna" })));

            expect(mockFetchUserTracksByHandle).toHaveBeenCalledWith("luna");
            expect(ids(result.current.trackList)).toEqual([1, 2]);
        });

        it("drops the artist's tracks if a new search starts while they load", async () => {
            const handleTracks = deferred();
            mockFetchUserTracksByHandle.mockReturnValue(handleTracks.promise);
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(1)] });
            const { result } = setup();

            let pending: Promise<void> = Promise.resolve();
            act(() => {
                pending = result.current.onHandleSearchArtistTracksByHandle(makeTrack(7, { handle: "luna" }));
            });
            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("new"));
                await vi.advanceTimersByTimeAsync(600);
            });
            await act(async () => {
                handleTracks.resolve({ data: [makeApiTrack(5)] });
                await pending;
            });

            expect(ids(result.current.trackList)).toEqual([1]);
            expect(result.current.searchTrack).toBe("new");
        });
    });

    describe("search filters", () => {
        it("doesn't search when it starts or when a filter changes with nothing typed", async () => {
            const { result } = setup();

            await act(async () => {
                result.current.searchGenreFilters.handleFilter(selectEvent("Rock"));
                await vi.advanceTimersByTimeAsync(600);
            });

            expect(mockFetchQueryable).not.toHaveBeenCalled();
            expect(result.current.trackList).toEqual([]);
        });

        it("searches the typed query with the chosen genre and sort", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiTrack(1)] });
            const { result } = setup();

            act(() => result.current.searchGenreFilters.handleFilter(selectEvent("Rock")));
            act(() => result.current.searchSortFilters.handleFilter(selectEvent("popular")));
            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("love"));
                await vi.advanceTimersByTimeAsync(600);
            });

            expect(mockFetchQueryable).toHaveBeenCalledWith("tracks", "love", "Rock", "popular");
            expect(ids(result.current.trackList)).toEqual([1]);
        });

        it("searches the typed query again when the genre changes", async () => {
            mockFetchQueryable
                .mockResolvedValueOnce({ data: [makeApiTrack(1)] })
                .mockResolvedValueOnce({ data: [makeApiTrack(2)] });
            const { result } = setup();

            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("love"));
                await vi.advanceTimersByTimeAsync(600);
            });
            await act(async () => {
                result.current.searchGenreFilters.handleFilter(selectEvent("Rock"));
            });

            expect(mockFetchQueryable).toHaveBeenLastCalledWith("tracks", "love", "Rock", "relevant");
            expect(ids(result.current.trackList)).toEqual([2]);
        });

        it("drops the results for an older genre when a newer one arrives first", async () => {
            const rockResults = deferred();
            mockFetchQueryable
                .mockResolvedValueOnce({ data: [makeApiTrack(1)] })
                .mockReturnValueOnce(rockResults.promise)
                .mockResolvedValueOnce({ data: [makeApiTrack(3)] });
            const { result } = setup();

            await act(async () => {
                result.current.onHandleSearchTracks(inputEvent("love"));
                await vi.advanceTimersByTimeAsync(600);
            });
            act(() => result.current.searchGenreFilters.handleFilter(selectEvent("Rock")));
            await act(async () => {
                result.current.searchGenreFilters.handleFilter(selectEvent("Pop"));
            });
            await act(async () => {
                rockResults.resolve({ data: [makeApiTrack(2)] });
            });

            expect(ids(result.current.trackList)).toEqual([3]);
        });

        it("searches artists with the chosen genre and sort", async () => {
            mockFetchQueryable.mockResolvedValue({ data: [makeApiUser(1)] });
            const { result } = setup();

            act(() => result.current.onHandleSearchType(selectEvent("artists")));
            act(() => result.current.searchGenreFilters.handleFilter(selectEvent("Rock")));
            act(() => result.current.searchSortFilters.handleFilter(selectEvent("popular")));
            await act(async () => {
                result.current.onHandleSearchArtists(inputEvent("dj"));
                await vi.advanceTimersByTimeAsync(600);
            });

            expect(mockFetchQueryable).toHaveBeenCalledWith("users", "dj", "Rock", "popular");
            expect(result.current.artistList.map((artist) => artist.user_id)).toEqual([1]);
        });

        it("searches the typed artist query again when the sort changes", async () => {
            mockFetchQueryable
                .mockResolvedValueOnce({ data: [makeApiUser(1)] })
                .mockResolvedValueOnce({ data: [makeApiUser(2)] });
            const { result } = setup();

            act(() => result.current.onHandleSearchType(selectEvent("artists")));
            await act(async () => {
                result.current.onHandleSearchArtists(inputEvent("dj"));
                await vi.advanceTimersByTimeAsync(600);
            });
            await act(async () => {
                result.current.searchSortFilters.handleFilter(selectEvent("recent"));
            });

            expect(mockFetchQueryable).toHaveBeenLastCalledWith("users", "dj", "", "recent");
            expect(mockFetchQueryable).not.toHaveBeenCalledWith("tracks", expect.anything(), expect.anything(), expect.anything());
            expect(result.current.artistList.map((artist) => artist.user_id)).toEqual([2]);
        });
    });
});
