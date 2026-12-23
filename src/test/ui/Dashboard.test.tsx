// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen, act, within } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Dashboard from "../../ui/Dashboard";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { makeApiTrack, makeApiUser, makePlaylist, makeTrack, makeTracks } from "../fixtures";
import { fetchTopArtists, fetchTrackById, fetchTrackFeed, fetchUserTracksByID } from "../../utils/data";
import type { Playlist, TrackObject } from "../../types/object_types";

vi.mock("../../utils/data", () => ({
    fetchTrackById: vi.fn(),
    fetchTrackFeed: vi.fn(),
    fetchQueryable: vi.fn(),
    fetchUserTracksByID: vi.fn(),
    fetchTopArtists: vi.fn(),
}));

// Web Audio / canvas are covered by Visualizer's own tests.
vi.mock("../../ui/dashboard_components/audioplayer_components/Visualizer", () => ({ default: () => null }));

const mockFetchTrackById = vi.mocked(fetchTrackById);
const mockFetchTrackFeed = vi.mocked(fetchTrackFeed);
// trending and latest share fetchTrackFeed, so each feed gets its own mock to set their results apart
const mockFetchTrending = vi.fn();
const mockFetchLatest = vi.fn();
const mockFetchTopArtists = vi.mocked(fetchTopArtists);
const mockFetchUserTracksByID = vi.mocked(fetchUserTracksByID);

function render_() {
    return render(<Dashboard />, { wrapper: SnackbarProvider });
}

// lets the trending and latest fetches started on mount resolve
async function flushInitialFetch() {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
    });
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

function stored<T>(key: string): T {
    return JSON.parse(localStorage.getItem(key) ?? "null");
}

function trackFromApi(id: number) {
    return { data: makeApiTrack(id) };
}

function sectionFor(heading: string) {
    return screen.getByRole("heading", { level: 1, name: heading }).closest(".ExtraListPane") as HTMLElement;
}

async function playFromTrending(title: string) {
    await act(async () => {
        fireEvent.click(within(sectionFor("Trending Tracks")).getByText(title).closest("button")!);
    });
}

// found from its Recents tab rather than a class name, so restyling the pane doesn't break it
function playlistPane() {
    return within(screen.getByRole("button", { name: "Recents" }).closest(".Pane") as HTMLElement);
}

// found from its search box rather than a class name, so restyling the pane doesn't break it
function searchPane() {
    return within(screen.getByPlaceholderText(/^Search (Tracks|Artists)/).closest(".Pane") as HTMLElement);
}

function mainPlayer() {
    return document.querySelector(".AudioPlayer") as HTMLElement;
}

describe("Dashboard", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        localStorage.clear();
        mockFetchTrackById.mockReset();
        mockFetchTrackFeed.mockReset().mockImplementation((endpoint, ...args) =>
            endpoint === "trending" ? mockFetchTrending(...args) : mockFetchLatest(...args),
        );
        mockFetchTrending.mockReset().mockResolvedValue({ data: [makeApiTrack(1), makeApiTrack(2)] });
        mockFetchLatest.mockReset().mockResolvedValue({ data: [makeApiTrack(3)] });
        mockFetchTopArtists.mockReset().mockResolvedValue({ data: [] });
        mockFetchUserTracksByID.mockReset();
        mockFetchTrackById.mockImplementation(async (id: number) => trackFromApi(id));

        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.spyOn(console, "log").mockImplementation(() => {});
        // jsdom has no media playback.
        vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
        vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    describe("discovery sections", () => {
        it("loads trending, latest and top artists on mount and shows skeletons until they load", async () => {
            const { container } = render_();

            expect(mockFetchTrending).toHaveBeenCalledTimes(1);
            expect(mockFetchLatest).toHaveBeenCalledTimes(1);
            expect(mockFetchTopArtists).toHaveBeenCalledTimes(1);
            expect(container.querySelectorAll(".skeleton-heading")).toHaveLength(3);

            await flushInitialFetch();

            expect(mockFetchTrending).toHaveBeenCalledTimes(1);
            expect(mockFetchLatest).toHaveBeenCalledTimes(1);
            expect(container.querySelectorAll(".skeleton-heading")).toHaveLength(0);
            expect(within(sectionFor("Trending Tracks")).getByText("Track 1")).toBeTruthy();
            expect(within(sectionFor("Latest Tracks")).getByText("Track 3")).toBeTruthy();
        });
    });

    describe("top artists", () => {
        it("plays an artist's tracks from the first one when the artist is clicked", async () => {
            mockFetchTopArtists.mockResolvedValue({ data: [makeApiUser(7)] });
            mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(21), makeApiTrack(22), makeApiTrack(23)] });
            render_();
            await flushInitialFetch();

            await act(async () => {
                fireEvent.click(within(sectionFor("Top Artists")).getByText("Artist 7").closest("button")!);
            });

            expect(mockFetchUserTracksByID).toHaveBeenCalledWith(7);
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(21);
            expect(stored<TrackObject[]>("track_queue").map((track) => track.track_id)).toEqual([21, 22, 23]);
            expect(stored<number>("current_track_index")).toBe(0);
        });

        it("lists the clicked artist's tracks in the search pane", async () => {
            mockFetchTopArtists.mockResolvedValue({ data: [makeApiUser(7)] });
            mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(21), makeApiTrack(22)] });
            render_();
            await flushInitialFetch();

            await act(async () => {
                fireEvent.click(within(sectionFor("Top Artists")).getByText("Artist 7").closest("button")!);
            });

            expect(searchPane().getByText("Track 21")).toBeTruthy();
            expect(searchPane().getByText("Track 22")).toBeTruthy();
            expect(mockFetchUserTracksByID).toHaveBeenCalledTimes(1);
        });
    });

    describe("playing a track", () => {
        it("saves the current track and loads it into the player on the next visit", async () => {
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 2");

            expect(stored<TrackObject>("current_track").track_id).toBe(2);

            cleanup();
            render_();
            await flushInitialFetch();

            expect(within(mainPlayer()).getByRole("heading", { level: 2 }).textContent?.trim()).toBe("Track 2");
            expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://example.com/stream/2");
        });

        it("loads the track into the player and announces it", async () => {
            render_();
            await flushInitialFetch();

            await playFromTrending("Track 2");

            expect(mockFetchTrackById).toHaveBeenCalledWith(2);
            expect(within(mainPlayer()).getByRole("heading", { level: 2 }).textContent?.trim()).toBe("Track 2");
            expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://example.com/stream/2");
            expect(snackbarText()).toBe("Now playing:\nTrack 2\nartist2");
        });

        it("adds the track to the front of recents without duplicates", async () => {
            render_();
            await flushInitialFetch();

            await playFromTrending("Track 1");
            await playFromTrending("Track 2");
            await playFromTrending("Track 1");

            expect(stored<TrackObject[]>("recent_tracks").map((t) => t.track_id)).toEqual([1, 2]);
        });

        it("caps recents at 50 entries", async () => {
            localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(50, 100)));
            render_();
            await flushInitialFetch();

            await playFromTrending("Track 1");

            const recents = stored<TrackObject[]>("recent_tracks");
            expect(recents).toHaveLength(50);
            expect(recents[0].track_id).toBe(1);
            expect(recents.some((t) => t.track_id === 149)).toBe(false);
        });

        it("plays the list's copy of a track that fails to load, without adding it to the recents", async () => {
            mockFetchTrackById.mockRejectedValue(new Error("404"));
            render_();
            await flushInitialFetch();

            await playFromTrending("Track 1");

            expect(snackbarText()).toBe("Now playing:\nTrack 1\nartist1");
            expect(stored<TrackObject>("current_track").track_id).toBe(1);
            expect(localStorage.getItem("recent_tracks")).toBe("[]");
        });

        it("skips to the track after one that can neither load nor stream", async () => {
            localStorage.setItem("track_queue", JSON.stringify(makeTracks(3)));
            localStorage.setItem("current_track", JSON.stringify(makeTrack(1)));
            mockFetchTrackById.mockImplementation(async (id: number) => {
                if (id === 2) throw new Error("404");
                return trackFromApi(id);
            });
            render_();
            await flushInitialFetch();

            const audio = document.querySelector("audio") as HTMLAudioElement;

            await act(async () => { fireEvent.ended(audio); });
            expect(stored<TrackObject>("current_track").track_id).toBe(2);

            // the track's own node fails, then the Audius stream endpoint fails too
            fireEvent.error(audio);
            fireEvent.error(audio);
            await act(async () => { await vi.advanceTimersByTimeAsync(1500); });

            expect(stored<TrackObject>("current_track").track_id).toBe(3);
        });

        describe("when requests overlap", () => {
            // each fetch waits until the test settles it, so responses can arrive in any order
            function deferFetches() {
                const pending = new Map<number, { resolve: () => void; reject: () => void }>();

                mockFetchTrackById.mockImplementation((id: number) => new Promise((resolve, reject) => {
                    pending.set(id, {
                        resolve: () => resolve(trackFromApi(id)),
                        reject: () => reject(new Error("404")),
                    });
                }));

                return async (id: number, outcome: "resolve" | "reject") => {
                    await act(async () => {
                        pending.get(id)![outcome]();
                    });
                };
            }

            it("plays the most recently clicked track when an older request finishes last", async () => {
                const settle = deferFetches();
                render_();
                await flushInitialFetch();

                await playFromTrending("Track 1");
                await playFromTrending("Track 2");

                await settle(2, "resolve");
                await settle(1, "resolve");

                expect(within(mainPlayer()).getByRole("heading", { level: 2 }).textContent?.trim()).toBe("Track 2");
                expect(document.querySelector("audio")?.getAttribute("src")).toBe("https://example.com/stream/2");
                expect(snackbarText()).toBe("Now playing:\nTrack 2\nartist2");
                expect(stored<TrackObject[]>("recent_tracks").map((t) => t.track_id)).toEqual([2]);
            });

            it("does not show an error when an older request fails after a newer one succeeds", async () => {
                const settle = deferFetches();
                render_();
                await flushInitialFetch();

                await playFromTrending("Track 1");
                await playFromTrending("Track 2");

                await settle(2, "resolve");
                await settle(1, "reject");

                expect(within(mainPlayer()).getByRole("heading", { level: 2 }).textContent?.trim()).toBe("Track 2");
                expect(snackbarText()).toBe("Now playing:\nTrack 2\nartist2");
            });
        });
    });

    describe("favorites", () => {
        async function toggleFavoriteOfCurrent() {
            await act(async () => {
                fireEvent.click(within(mainPlayer()).getByLabelText("favorite"));
            });
        }

        it("adds and removes the current track", async () => {
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 1");

            await toggleFavoriteOfCurrent();
            expect(stored<TrackObject[]>("favorite_tracks").map((t) => t.track_id)).toEqual([1]);
            expect(snackbarText()).toBe("Added track to favorites!");
            expect(within(mainPlayer()).getByLabelText("favorite").querySelector("img")?.getAttribute("src")).toBe(
                "/assets/favorite_icons/favorited.svg",
            );

            await toggleFavoriteOfCurrent();
            expect(stored<TrackObject[]>("favorite_tracks")).toEqual([]);
            expect(snackbarText()).toContain("Removed track from favorites!");
        });

        it("loads persisted favorites into the Favorites tab", () => {
            localStorage.setItem("favorite_tracks", JSON.stringify([makeTrack(77)]));
            render_();

            fireEvent.click(screen.getByText("Favorites"));

            const list = screen.getByText("Track 77").closest("ul") as HTMLElement;
            expect(list.className).toBe("ScrollList");
        });

        it("deleting a favorite from the list removes it and shows a snackbar", () => {
            localStorage.setItem("favorite_tracks", JSON.stringify([makeTrack(1), makeTrack(2)]));
            render_();
            fireEvent.click(screen.getByText("Favorites"));

            const row = screen.getByText("Track 1").closest(".ListRow") as HTMLElement;
            fireEvent.click(within(row).getByLabelText(/^More actions for/));
            fireEvent.click(screen.getByText("Remove"));

            expect(stored<TrackObject[]>("favorite_tracks").map((t) => t.track_id)).toEqual([2]);
            expect(snackbarText()).toContain("Removed track from list.");
        });
    });

    describe("playlists", () => {
        function openPlaylistMenu() {
            fireEvent.click(within(mainPlayer()).getByLabelText("playlist menu"));
        }

        it("renames a playlist with a trimmed name", async () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", makeTracks(2), "Chill")]));
            render_();
            await flushInitialFetch();
            fireEvent.click(screen.getByText("Playlists"));
            fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

            fireEvent.click(playlistPane().getByLabelText("rename playlist"));
            fireEvent.change(playlistPane().getByPlaceholderText("Playlist name"), { target: { value: "  Late Night  " } });
            fireEvent.click(document.querySelector(".PopupMenu.OpensDown button") as HTMLButtonElement);

            expect(stored<Playlist[]>("user_playlists").map((p) => p.name)).toEqual(["Late Night"]);
            expect(playlistPane().getByRole("heading", { level: 2 }).textContent).toBe("Late Night");
        });

        it("creates a playlist from the current track with a trimmed name", async () => {
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 1");
            openPlaylistMenu();

            fireEvent.change(within(mainPlayer()).getByPlaceholderText("Playlist"), { target: { value: "  Mix  " } });
            fireEvent.click(within(mainPlayer()).getByText("+"));

            const playlists = stored<Playlist[]>("user_playlists");
            expect(playlists).toHaveLength(1);
            expect(playlists[0].name).toBe("Mix");
            expect(playlists[0].tracks.map((t) => t.track_id)).toEqual([1]);
            expect(typeof playlists[0].id).toBe("string");
            expect(snackbarText()).toBe("Playlist created!\n(Mix)");
        });

        it("adds the current track to an existing playlist only once", async () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 2");
            openPlaylistMenu();

            fireEvent.click(within(mainPlayer()).getByText("Chill"));
            fireEvent.click(within(mainPlayer()).getByText("Chill"));

            expect(stored<Playlist[]>("user_playlists")[0].tracks.map((t) => t.track_id)).toEqual([9, 2]);
        });

        it("does not change other playlists when adding a track", async () => {
            const other = makePlaylist("p2", [makeTrack(9)], "Other");
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(8)], "Chill"), other]));
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 1");
            openPlaylistMenu();

            fireEvent.click(within(mainPlayer()).getByText("Chill"));

            expect(stored<Playlist[]>("user_playlists")[1]).toEqual(other);
        });

        it("deletes a playlist", () => {
            localStorage.setItem(
                "user_playlists",
                JSON.stringify([makePlaylist("p1", [makeTrack(1)], "Keep"), makePlaylist("p2", [makeTrack(2)], "Drop")]),
            );
            render_();
            fireEvent.click(screen.getByText("Playlists"));

            const row = playlistPane().getByText("Drop").closest(".ListRow") as HTMLElement;
            fireEvent.click(within(row).getByLabelText("delete playlist"));

            expect(stored<Playlist[]>("user_playlists").map((p) => p.name)).toEqual(["Keep"]);
            expect(snackbarText()).toContain("Removed playlist.");
        });

        it("removes a track from inside a playlist", () => {
            localStorage.setItem(
                "user_playlists",
                JSON.stringify([makePlaylist("p1", [makeTrack(1), makeTrack(2)], "Chill")]),
            );
            render_();
            fireEvent.click(screen.getByText("Playlists"));
            fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

            const row = playlistPane().getByText("Track 1").closest(".ListRow") as HTMLElement;
            fireEvent.click(within(row).getByLabelText(/^More actions for/));
            fireEvent.click(screen.getByText("Remove"));

            expect(stored<Playlist[]>("user_playlists")[0].tracks.map((t) => t.track_id)).toEqual([2]);
            expect(snackbarText()).toContain("Removed track from playlist.");
        });

        it("adds a track from Recents to a playlist through its more actions menu", () => {
            localStorage.setItem("recent_tracks", JSON.stringify([makeTrack(1), makeTrack(2)]));
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [], "Chill")]));
            render_();

            const row = playlistPane().getByText("Track 2").closest(".ListRow") as HTMLElement;
            fireEvent.click(within(row).getByLabelText("More actions for Track 2"));
            fireEvent.click(within(document.querySelector(".PopupMenu.Floating") as HTMLElement).getByText("Add to Playlist"));
            fireEvent.click(within(document.querySelector(".PopupMenu.Floating") as HTMLElement).getByText("Chill"));

            expect(stored<Playlist[]>("user_playlists")[0].tracks.map((t) => t.track_id)).toEqual([2]);
            expect(snackbarText()).toBe("Track added to Chill!");
        });

        it("keeps a playlist open, and saved, after its last track is removed", () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(1)], "Chill")]));
            render_();
            fireEvent.click(screen.getByText("Playlists"));
            fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

            const row = playlistPane().getByText("Track 1").closest(".ListRow") as HTMLElement;
            fireEvent.click(within(row).getByLabelText(/^More actions for/));
            fireEvent.click(screen.getByText("Remove"));

            const playlists = stored<Playlist[]>("user_playlists");
            expect(playlists).toHaveLength(1);
            expect(playlists[0].tracks).toEqual([]);
            expect(playlistPane().getByRole("heading", { level: 2, name: "Chill" })).toBeTruthy();
            expect(playlistPane().getByText("Chill is empty!")).toBeTruthy();
        });
    });

    // before anything has played, the player holds a placeholder track (track_id -1) that must never be saved.
    // these tests only check that a message is shown, not its wording, so the snackbar text can change freely
    describe("with no track loaded", () => {
        function openPlaylistMenu() {
            fireEvent.click(within(mainPlayer()).getByLabelText("playlist menu"));
        }

        it("the favorite button saves nothing and says no track is loaded", async () => {
            render_();
            await flushInitialFetch();

            await act(async () => {
                fireEvent.click(within(mainPlayer()).getByLabelText("favorite"));
            });

            expect(stored<TrackObject[]>("favorite_tracks")).toEqual([]);
            expect(snackbarText()).toBeTruthy();
            expect(within(mainPlayer()).getByLabelText("favorite").querySelector("img")?.getAttribute("src")).toBe(
                "/assets/favorite_icons/not_favorited.svg",
            );
        });

        it("creating a playlist from the player creates nothing and says no track is loaded", async () => {
            render_();
            await flushInitialFetch();
            openPlaylistMenu();

            fireEvent.change(within(mainPlayer()).getByPlaceholderText("Playlist"), { target: { value: "Road Trip" } });
            fireEvent.click(within(mainPlayer()).getByText("+"));

            expect(stored<Playlist[]>("user_playlists")).toEqual([]);
            expect(snackbarText()).toBeTruthy();
        });

        it("adding to a playlist from the player leaves it unchanged and says no track is loaded", async () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
            render_();
            await flushInitialFetch();
            openPlaylistMenu();

            fireEvent.click(within(mainPlayer()).getByText("Chill"));

            expect(stored<Playlist[]>("user_playlists")[0].tracks.map((t) => t.track_id)).toEqual([9]);
            expect(snackbarText()).toBeTruthy();
        });

        it("still creates an empty playlist from the Playlists tab", async () => {
            render_();
            await flushInitialFetch();
            fireEvent.click(screen.getByText("Playlists"));

            fireEvent.click(playlistPane().getByLabelText("create playlist"));
            fireEvent.change(playlistPane().getByPlaceholderText("Playlist name"), { target: { value: "Road Trip" } });
            fireEvent.click(document.querySelector(".PopupMenu.OpensDown button") as HTMLButtonElement);

            const playlists = stored<Playlist[]>("user_playlists");
            expect(playlists.map((p) => p.name)).toEqual(["Road Trip"]);
            expect(playlists[0].tracks).toEqual([]);
            expect(snackbarText()).toBeTruthy();
        });
    });

    describe("Play All with shuffle on", () => {
        it("starts Favorites from a random track and shuffles the rest after it", async () => {
            localStorage.setItem("favorite_tracks", JSON.stringify(makeTracks(4)));
            render_();
            await flushInitialFetch();
            fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle Off" }));
            fireEvent.click(screen.getByText("Favorites"));

            // 0.5 of 4 tracks → Track 3 starts; the other values only order the rest
            vi.spyOn(Math, "random").mockReturnValueOnce(0.5).mockReturnValue(0.3);
            const playAll = playlistPane().getAllByText("Play All").find((button) => button.style.display !== "none")!;
            await act(async () => {
                fireEvent.click(playAll);
            });

            expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
            const shuffled = stored<TrackObject[]>("shuffle_track_queue").map((track) => track.track_id);
            expect(shuffled[0]).toBe(3);
            expect([...shuffled].sort()).toEqual([1, 2, 3, 4]);
            expect(stored<number>("current_track_index")).toBe(0);
        });
    });

    describe("deleting queued tracks", () => {
        // Favorites and trending both hold tracks 1-4, so the same tracks can be queued from either list.
        beforeEach(() => {
            localStorage.setItem("favorite_tracks", JSON.stringify(makeTracks(4)));
            mockFetchTrending.mockResolvedValue({ data: [1, 2, 3, 4].map((id) => makeApiTrack(id)) });
        });

        function upNextTitles() {
            return Array.from(document.querySelectorAll(".UpNextTitle")).map((title) => title.textContent);
        }

        // The row for a track in whichever playlist pane list is currently shown.
        function shownRow(title: string) {
            const element = playlistPane()
                .getAllByText(title)
                .find((el) => !el.closest("ul.hidden") && el.closest("ul")?.style.display !== "none");
            return element?.closest(".ListRow") as HTMLElement;
        }

        async function playFromPane(title: string) {
            await act(async () => {
                fireEvent.click(within(shownRow(title)).getAllByRole("button")[0]);
            });
        }

        function deleteFromPane(title: string) {
            fireEvent.click(within(shownRow(title)).getByLabelText(/^More actions for/));
            fireEvent.click(screen.getByText("Remove"));
        }

        async function endTrack() {
            await act(async () => {
                fireEvent.ended(document.querySelector("audio") as HTMLAudioElement);
            });
        }

        function nowPlaying() {
            return within(mainPlayer()).getByRole("heading", { level: 2 }).textContent?.trim();
        }

        async function playFromFavorites(title: string) {
            render_();
            await flushInitialFetch();
            fireEvent.click(screen.getByText("Favorites"));
            await playFromPane(title);
        }

        function enableShuffle() {
            // Sort keys for the non-playing tracks [2, 3, 4] → shuffled order [1, 4, 3, 2].
            vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
            fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle Off" }));
        }

        it("deleting an upcoming track removes it from up next and from playback", async () => {
            await playFromFavorites("Track 2");
            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);

            deleteFromPane("Track 3");
            expect(upNextTitles()).toEqual(["Track 4"]);

            await endTrack();
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(4);
        });

        it("deleting a track before the playing one keeps playback on course", async () => {
            await playFromFavorites("Track 2");

            deleteFromPane("Track 1");
            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);

            await endTrack();
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
        });

        it("deleting the playing track lets it finish, then continues with the track after it", async () => {
            await playFromFavorites("Track 2");

            deleteFromPane("Track 2");
            expect(nowPlaying()).toBe("Track 2");
            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);

            await endTrack();
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
        });

        it("deleting the first track while it plays still continues with the next one", async () => {
            await playFromFavorites("Track 1");

            deleteFromPane("Track 1");
            expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);

            await endTrack();
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(2);
        });

        it("does not touch a queue started from a different list", async () => {
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 1");

            fireEvent.click(screen.getByText("Favorites"));
            deleteFromPane("Track 3");

            expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);
        });

        it("deleting from Recents does not touch a queue started from Favorites", async () => {
            await playFromFavorites("Track 1");
            await endTrack(); // Track 2 now plays, so Recents holds tracks 1 and 2

            fireEvent.click(screen.getByText("Recents"));
            deleteFromPane("Track 1");

            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);
        });

        it("deleting from a playlist updates a queue started from that playlist", async () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", makeTracks(3), "Chill")]));
            render_();
            await flushInitialFetch();
            fireEvent.click(screen.getByText("Playlists"));
            fireEvent.click(playlistPane().getByText("Chill").closest("button")!);
            await playFromPane("Track 1");

            deleteFromPane("Track 2");

            expect(upNextTitles()).toEqual(["Track 3"]);
        });

        describe("clearing a list", () => {
            // Every list has a Clear button; only the open tab's is displayed.
            function clickShownClear() {
                fireEvent.click(playlistPane().getAllByText("Clear").find((button) => button.style.display !== "none")!);
            }

            it("clearing Favorites empties a queue started from Favorites, and the playing track finishes", async () => {
                await playFromFavorites("Track 2");
                const fetches = mockFetchTrackById.mock.calls.length;

                clickShownClear();

                expect(upNextTitles()).toEqual([]);
                expect(nowPlaying()).toBe("Track 2");

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenCalledTimes(fetches);
            });

            it("clearing Favorites leaves a queue started from another list alone", async () => {
                render_();
                await flushInitialFetch();
                await playFromTrending("Track 1");

                fireEvent.click(screen.getByText("Favorites"));
                clickShownClear();

                expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);
            });

            it("clearing Recents empties a queue started from Recents", async () => {
                localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(3)));
                render_();
                await flushInitialFetch();
                fireEvent.click(screen.getByText("Recents"));
                await playFromPane("Track 1");

                clickShownClear();

                expect(upNextTitles()).toEqual([]);
            });

            describe("playlists", () => {
                beforeEach(() => {
                    localStorage.setItem(
                        "user_playlists",
                        JSON.stringify([makePlaylist("p1", makeTracks(3), "Chill"), makePlaylist("p2", makeTracks(2), "Gym")]),
                    );
                });

                async function playFromPlaylist(name: string, title: string) {
                    render_();
                    await flushInitialFetch();
                    fireEvent.click(screen.getByText("Playlists"));
                    fireEvent.click(playlistPane().getByText(name).closest("button")!);
                    await playFromPane(title);
                }

                it("clearing the open playlist empties a queue started from it", async () => {
                    await playFromPlaylist("Chill", "Track 1");

                    clickShownClear();

                    expect(upNextTitles()).toEqual([]);
                });

                it("deleting a playlist empties a queue started from it", async () => {
                    await playFromPlaylist("Chill", "Track 1");
                    fireEvent.click(screen.getByText("< Back"));

                    const row = playlistPane().getByText("Chill").closest(".ListRow") as HTMLElement;
                    fireEvent.click(within(row).getByLabelText("delete playlist"));

                    expect(upNextTitles()).toEqual([]);
                });

                it("deleting a different playlist leaves the queue alone", async () => {
                    await playFromPlaylist("Chill", "Track 1");
                    fireEvent.click(screen.getByText("< Back"));

                    const row = playlistPane().getByText("Gym").closest(".ListRow") as HTMLElement;
                    fireEvent.click(within(row).getByLabelText("delete playlist"));

                    expect(upNextTitles()).toEqual(["Track 2", "Track 3"]);
                });

                it("clearing all playlists empties a queue started from any of them", async () => {
                    await playFromPlaylist("Gym", "Track 1");
                    fireEvent.click(screen.getByText("< Back"));

                    clickShownClear();

                    expect(upNextTitles()).toEqual([]);
                });
            });

            it.each([
                ["all playlists", true],
                ["the open playlist", false],
            ])("clearing %s empties a queue started from it, and undo brings back the playlist", async (_, goBack) => {
                localStorage.setItem("user_playlists", JSON.stringify([
                    makePlaylist("p1", makeTracks(3), "Chill"),
                    makePlaylist("p2", [], "Empty"),
                ]));
                render_();
                await flushInitialFetch();
                fireEvent.click(screen.getByText("Playlists"));
                fireEvent.click(playlistPane().getByText("Chill").closest("button")!);
                await playFromPane("Track 1");
                if (goBack) fireEvent.click(screen.getByText("< Back"));
                const before = stored<Playlist[]>("user_playlists");

                clickShownClear();
                expect(stored<Playlist[]>("user_playlists")).not.toEqual(before);
                expect(upNextTitles()).toEqual([]);

                fireEvent.click(screen.getByText("Undo"));
                expect(stored<Playlist[]>("user_playlists")).toEqual(before);
            });

            it("clearing while shuffled empties the queue, and it stays empty after turning shuffle off", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();

                clickShownClear();
                expect(upNextTitles()).toEqual([]);

                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));
                expect(upNextTitles()).toEqual([]);
            });
        });

        describe("removing a track from the queue directly", () => {
            function removeFromQueue(title: string) {
                const row = Array.from(document.querySelectorAll(".UpNextItem"))
                    .find((item) => item.querySelector(".UpNextTitle")?.textContent === title) as HTMLElement;
                fireEvent.click(within(row).getByRole("button"));
            }

            it("removes it from up next and from playback, even for a queue not started from a saved list", async () => {
                render_();
                await flushInitialFetch();
                await playFromTrending("Track 1");

                removeFromQueue("Track 2");
                expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);
                expect(nowPlaying()).toBe("Track 1");

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
            });

            it("leaves the list the queue was started from untouched", async () => {
                await playFromFavorites("Track 1");

                removeFromQueue("Track 3");

                expect(upNextTitles()).toEqual(["Track 2", "Track 4"]);
                expect(stored<TrackObject[]>("favorite_tracks").map((track) => track.track_id)).toEqual([1, 2, 3, 4]);
            });

            it("while shuffled, keeps the shuffled order and stays removed after turning shuffle off", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();

                removeFromQueue("Track 3");
                expect(upNextTitles()).toEqual(["Track 4", "Track 2"]);

                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));
                expect(upNextTitles()).toEqual(["Track 2", "Track 4"]);
            });
        });

        describe("playing a track next", () => {
            function playNextFromPane(title: string) {
                fireEvent.click(within(shownRow(title)).getByLabelText(/^More actions for/));
                fireEvent.click(screen.getByText("Play Next"));
            }

            it("moves a queued track to right after the playing one, and plays it next", async () => {
                await playFromFavorites("Track 1");

                playNextFromPane("Track 4");

                expect(upNextTitles()).toEqual(["Track 4", "Track 2", "Track 3"]);
                expect(snackbarText()).toBe("Playing next:\nTrack 4\nartist4");

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenLastCalledWith(4);
            });

            it("inserts a track from another list after the playing one", async () => {
                localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
                await playFromFavorites("Track 1");
                fireEvent.click(screen.getByText("Playlists"));
                fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

                playNextFromPane("Track 9");

                expect(upNextTitles()).toEqual(["Track 9", "Track 2", "Track 3", "Track 4"]);
            });

            it("leaves the queue alone for the track that is already playing", async () => {
                await playFromFavorites("Track 1");

                playNextFromPane("Track 1");

                expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);
            });

            it("starts a queue from the playing track when there is none, e.g. after a reload", async () => {
                localStorage.setItem("current_track", JSON.stringify(makeTrack(1)));
                render_();
                await flushInitialFetch();
                fireEvent.click(screen.getByText("Favorites"));

                playNextFromPane("Track 3");

                expect(upNextTitles()).toEqual(["Track 3"]);

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
            });

            it("while shuffled, only changes the shuffled order", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();
                expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2"]);

                playNextFromPane("Track 2");

                expect(upNextTitles()).toEqual(["Track 2", "Track 4", "Track 3"]);
            });

            it("a track added while shuffled stays up next after turning shuffle off", async () => {
                localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
                await playFromFavorites("Track 1");
                enableShuffle();
                fireEvent.click(screen.getByText("Playlists"));
                fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

                playNextFromPane("Track 9");
                expect(upNextTitles()).toEqual(["Track 9", "Track 4", "Track 3", "Track 2"]);

                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));
                expect(upNextTitles()).toEqual(["Track 9", "Track 2", "Track 3", "Track 4"]);
            });
        });

        describe("playing a track last", () => {
            function playLastFromPane(title: string) {
                fireEvent.click(within(shownRow(title)).getByLabelText(/^More actions for/));
                fireEvent.click(screen.getByText("Play Last"));
            }

            it("adds a track from another list to the end of the queue", async () => {
                localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
                await playFromFavorites("Track 1");
                fireEvent.click(screen.getByText("Playlists"));
                fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

                playLastFromPane("Track 9");

                expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4", "Track 9"]);
                expect(snackbarText()).toBe("Playing last:\nTrack 9\nartist9");
            });

            it("moves a queued track to the end instead of adding it twice", async () => {
                await playFromFavorites("Track 1");

                playLastFromPane("Track 2");

                expect(upNextTitles()).toEqual(["Track 3", "Track 4", "Track 2"]);
            });

            it("a track added while shuffled stays last after turning shuffle off", async () => {
                localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", [makeTrack(9)], "Chill")]));
                await playFromFavorites("Track 1");
                enableShuffle();
                fireEvent.click(screen.getByText("Playlists"));
                fireEvent.click(playlistPane().getByText("Chill").closest("button")!);

                playLastFromPane("Track 9");
                expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2", "Track 9"]);

                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));
                expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4", "Track 9"]);
            });

            it("keeps the playing track when a track before it moves to the end", async () => {
                await playFromFavorites("Track 2");

                playLastFromPane("Track 1");

                expect(upNextTitles()).toEqual(["Track 3", "Track 4", "Track 1"]);

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenLastCalledWith(3);
            });
        });

        describe("playing a track alone", () => {
            async function playAloneFromPane(title: string) {
                fireEvent.click(within(shownRow(title)).getByLabelText(/^More actions for/));
                await act(async () => {
                    fireEvent.click(screen.getByText("Play Alone"));
                });
            }

            it("plays only that track, with nothing up next, and stops when it ends", async () => {
                await playFromFavorites("Track 1");
                expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);

                await playAloneFromPane("Track 3");

                expect(nowPlaying()).toBe("Track 3");
                expect(upNextTitles()).toEqual([]);
                expect(stored<TrackObject[]>("track_queue")).toEqual([]);
                expect(stored<string | null>("queue_source")).toBeNull();

                const fetches = mockFetchTrackById.mock.calls.length;
                await endTrack();
                expect(mockFetchTrackById).toHaveBeenCalledTimes(fetches);
            });

            it("leaves the list it was played from untouched", async () => {
                await playFromFavorites("Track 1");

                await playAloneFromPane("Track 3");

                expect(stored<TrackObject[]>("favorite_tracks").map((track) => track.track_id)).toEqual([1, 2, 3, 4]);
            });
        });

        describe("clearing the queue", () => {
            function clearQueue() {
                fireEvent.click(within(document.querySelector(".UpNextList") as HTMLElement).getByRole("button", { name: "Clear" }));
            }

            it("empties the queue but keeps the list it came from", async () => {
                await playFromFavorites("Track 1");

                clearQueue();

                expect(upNextTitles()).toEqual([]);
                expect(screen.getByText("Nothing in the queue.")).toBeTruthy();
                expect(shownRow("Track 2")).toBeTruthy();
            });

            it("lets the playing track finish without playing anything after it", async () => {
                await playFromFavorites("Track 1");
                const fetches = mockFetchTrackById.mock.calls.length;

                clearQueue();
                await endTrack();

                expect(mockFetchTrackById).toHaveBeenCalledTimes(fetches);
            });
        });

        describe("while shuffled", () => {
            it("keeps the shuffled order and the playing track", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();
                expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2"]);

                deleteFromPane("Track 3");
                expect(upNextTitles()).toEqual(["Track 4", "Track 2"]);

                await endTrack();
                expect(mockFetchTrackById).toHaveBeenLastCalledWith(4);
            });

            it("a deleted track stays deleted after turning shuffle off", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();
                deleteFromPane("Track 3");

                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));

                expect(upNextTitles()).toEqual(["Track 2", "Track 4"]);
            });

            it("the queue still follows its list after turning shuffle off", async () => {
                await playFromFavorites("Track 1");
                enableShuffle();
                fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));

                expect(stored<string | null>("queue_source")).toBe("favorites");

                deleteFromPane("Track 3");
                expect(upNextTitles()).toEqual(["Track 2", "Track 4"]);
            });

            it("deleting from an unrelated list does not reshuffle", async () => {
                render_();
                await flushInitialFetch();
                await playFromTrending("Track 1");
                enableShuffle();

                fireEvent.click(screen.getByText("Favorites"));
                deleteFromPane("Track 3");

                expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2"]);
            });
        });
    });

    describe("saved shuffle", () => {
        beforeEach(() => {
            mockFetchTrending.mockResolvedValue({ data: [1, 2, 3, 4].map((id) => makeApiTrack(id)) });
        });

        function upNextTitles() {
            return Array.from(document.querySelectorAll(".UpNextTitle")).map((title) => title.textContent);
        }

        it("starts shuffled when shuffle was on last time", async () => {
            localStorage.setItem("is_shuffle", "true");
            render_();
            await flushInitialFetch();

            // Sort keys for the non-playing tracks [2, 3, 4] → shuffled order [4, 3, 2].
            vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
            await playFromTrending("Track 1");

            expect(within(mainPlayer()).getByRole("button", { name: "Shuffle On" })).toBeTruthy();
            expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2"]);
        });

        it("saves shuffle when it is toggled", async () => {
            render_();
            await flushInitialFetch();
            await playFromTrending("Track 1");

            fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle Off" }));
            expect(stored<boolean>("is_shuffle")).toBe(true);

            fireEvent.click(within(mainPlayer()).getByRole("button", { name: "Shuffle On" }));
            expect(stored<boolean>("is_shuffle")).toBe(false);
        });

        it("keeps a saved shuffled queue's order and playing track after a reload", async () => {
            const [t1, t2, t3, t4] = makeTracks(4);
            localStorage.setItem("is_shuffle", "true");
            localStorage.setItem("track_queue", JSON.stringify([t1, t2, t3, t4]));
            localStorage.setItem("shuffle_track_queue", JSON.stringify([t4, t2, t1, t3]));
            localStorage.setItem("current_track_index", "1");
            localStorage.setItem("current_track", JSON.stringify(t2));
            const random = vi.spyOn(Math, "random");

            render_();
            await flushInitialFetch();

            expect(random).not.toHaveBeenCalled();
            expect(stored<number>("current_track_index")).toBe(1);
            expect(upNextTitles()).toEqual(["Track 1", "Track 3"]);

            await act(async () => {
                fireEvent.ended(document.querySelector("audio") as HTMLAudioElement);
            });
            expect(mockFetchTrackById).toHaveBeenLastCalledWith(1);
        });
    });
});
