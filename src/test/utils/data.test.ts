import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
    fetchTrackById,
    fetchQueryable,
    fetchTrackFeed,
    fetchUserTracksByID,
    fetchUserTracksByHandle,
} from "../../utils/data";

const BASE = "https://api.audius.co/v1";

function okResponse(body: unknown) {
    return { ok: true, status: 200, json: async () => body } as Response;
}

function errorResponse(status: number) {
    return { ok: false, status, json: async () => ({}) } as Response;
}

describe("Audius data layer", () => {
    const fetchMock = vi.fn<typeof fetch>();

    beforeEach(() => {
        fetchMock.mockReset();
        vi.stubGlobal("fetch", fetchMock);
        // Each function logs failures; keep test output clean.
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    // Every fetcher shares the same contract, so run the same checks on each.
    const cases: Array<{ name: string; call: () => Promise<unknown>; url: string }> = [
        { name: "fetchTrackById", call: () => fetchTrackById(42), url: `${BASE}/tracks/42` },
        {
            name: "fetchQueryable (tracks)",
            call: () => fetchQueryable("tracks", "lofi beats"),
            url: `${BASE}/tracks/search?limit=1000&query=lofi%20beats`,
        },
        { name: "fetchTrackFeed (trending)", call: () => fetchTrackFeed("trending", "", "week"), url: `${BASE}/tracks/trending?genre=&time=week` },
        { name: "fetchTrackFeed (latest)", call: () => fetchTrackFeed("latest"), url: `${BASE}/tracks/latest?genre=` },
        {
            name: "fetchQueryable (users)",
            call: () => fetchQueryable("users", "dj"),
            url: `${BASE}/users/search?limit=1000&query=dj`,
        },
        { name: "fetchUserTracksByID", call: () => fetchUserTracksByID(7), url: `${BASE}/users/7/tracks?limit=100` },
        {
            name: "fetchUserTracksByHandle",
            call: () => fetchUserTracksByHandle("luna"),
            url: `${BASE}/users/handle/luna/tracks?limit=100`,
        },
    ];

    describe.each(cases)("$name", ({ call, url }) => {
        it("requests the correct endpoint", async () => {
            fetchMock.mockResolvedValue(okResponse({ data: [] }));

            await call();

            expect(fetchMock).toHaveBeenCalledTimes(1);
            expect(fetchMock).toHaveBeenCalledWith(url);
        });

        it("returns the parsed JSON body on success", async () => {
            const body = { data: [{ id: 1 }] };
            fetchMock.mockResolvedValue(okResponse(body));

            await expect(call()).resolves.toEqual(body);
        });

        it("throws with the status code when the response is not ok", async () => {
            fetchMock.mockResolvedValue(errorResponse(503));

            await expect(call()).rejects.toThrow("Failed with code 503");
            expect(console.error).toHaveBeenCalled();
        });

        it("rethrows network errors", async () => {
            const networkError = new TypeError("Failed to fetch");
            fetchMock.mockRejectedValue(networkError);

            await expect(call()).rejects.toBe(networkError);
            expect(console.error).toHaveBeenCalledWith(networkError);
        });
    });

    it("URL-encodes special characters in search queries", async () => {
        fetchMock.mockResolvedValue(okResponse({ data: [] }));

        await fetchQueryable("tracks", "a&b=c/d?#");
        await fetchQueryable("users", "björk & co");

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            `${BASE}/tracks/search?limit=1000&query=a%26b%3Dc%2Fd%3F%23`,
        );
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            `${BASE}/users/search?limit=1000&query=bj%C3%B6rk%20%26%20co`,
        );
    });

    it("adds the genre and sort to a track search, encoded, and leaves them out when empty", async () => {
        fetchMock.mockResolvedValue(okResponse({ data: [] }));

        await fetchQueryable("tracks", "love", "R&B/Soul", "popular");
        await fetchQueryable("tracks", "love", "", "");

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            `${BASE}/tracks/search?limit=1000&query=love&genre=R%26B%2FSoul&sort_method=popular`,
        );
        // an empty genre would only find tracks with no genre, so it isn't sent
        expect(fetchMock).toHaveBeenNthCalledWith(2, `${BASE}/tracks/search?limit=1000&query=love`);
    });

    it("adds the genre and sort to an artist search, encoded, and leaves them out when empty", async () => {
        fetchMock.mockResolvedValue(okResponse({ data: [] }));

        await fetchQueryable("users", "dj", "Hip-Hop/Rap", "recent");
        await fetchQueryable("users", "dj", "", "");

        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            `${BASE}/users/search?limit=1000&query=dj&genre=Hip-Hop%2FRap&sort_method=recent`,
        );
        expect(fetchMock).toHaveBeenNthCalledWith(2, `${BASE}/users/search?limit=1000&query=dj`);
    });

    it("adds the genre and time to a track feed, encoded, and leaves the time out when empty", async () => {
        fetchMock.mockResolvedValue(okResponse({ data: [] }));

        await fetchTrackFeed("trending", "R&B/Soul", "month");
        await fetchTrackFeed("latest", "Hip-Hop/Rap");

        expect(fetchMock).toHaveBeenNthCalledWith(1, `${BASE}/tracks/trending?genre=R%26B%2FSoul&time=month`);
        // latest has no time range, so its URL stays as it was
        expect(fetchMock).toHaveBeenNthCalledWith(2, `${BASE}/tracks/latest?genre=Hip-Hop%2FRap`);
    });
});
