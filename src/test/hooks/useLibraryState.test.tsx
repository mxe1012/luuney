// @vitest-environment jsdom
import { renderHook, act, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { useLibraryState } from "../../hooks/useLibraryState";
import SnackbarProvider from "../../hooks/SnackbarContext";
import type { Playlist, TrackObject } from "../../types/object_types";
import { makePlaylist, makeTrack, makeTracks } from "../fixtures";

const PLACEHOLDER: TrackObject = { ...makeTrack(1), track_id: -1 };

function setup() {
    return renderHook(() => useLibraryState(), { wrapper: SnackbarProvider });
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

function stored<T>(key: string): T {
    return JSON.parse(localStorage.getItem(key) ?? "null");
}

function ids(list: TrackObject[]) {
    return list.map((track) => track.track_id);
}

describe("useLibraryState", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        cleanup();
    });

    describe("on start", () => {
        it("starts with empty recents, favorites and playlists", () => {
            const { result } = setup();

            expect(result.current.recents).toEqual([]);
            expect(result.current.favorites).toEqual([]);
            expect(result.current.playlists).toEqual([]);
        });

        it("restores the saved recents, favorites and playlists", () => {
            const playlist = makePlaylist("p1", makeTracks(2));
            localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(2)));
            localStorage.setItem("favorite_tracks", JSON.stringify([makeTrack(3)]));
            localStorage.setItem("user_playlists", JSON.stringify([playlist]));

            const { result } = setup();

            expect(ids(result.current.recents)).toEqual([1, 2]);
            expect(ids(result.current.favorites)).toEqual([3]);
            expect(result.current.playlists).toEqual([playlist]);
        });

        it("follows changes another tab makes", () => {
            const { result } = setup();

            act(() => {
                localStorage.setItem("favorite_tracks", JSON.stringify([makeTrack(4)]));
                window.dispatchEvent(new StorageEvent("storage", { key: "favorite_tracks" }));
            });

            expect(ids(result.current.favorites)).toEqual([4]);
        });
    });

    describe("recents", () => {
        it("adds a track to the front without duplicates", () => {
            const { result } = setup();

            act(() => result.current.addToRecents(makeTrack(1)));
            act(() => result.current.addToRecents(makeTrack(2)));
            act(() => result.current.addToRecents(makeTrack(1)));

            expect(ids(result.current.recents)).toEqual([1, 2]);
            expect(ids(stored<TrackObject[]>("recent_tracks"))).toEqual([1, 2]);
        });

        it("keeps only the 50 most recent tracks", () => {
            localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(50, 100)));
            const { result } = setup();

            act(() => result.current.addToRecents(makeTrack(1)));

            expect(result.current.recents).toHaveLength(50);
            expect(result.current.recents[0].track_id).toBe(1);
            expect(ids(result.current.recents)).not.toContain(149);
        });
    });

    describe("favorites", () => {
        it("adds a track and then removes it on the next toggle", () => {
            const { result } = setup();

            act(() => result.current.toggleFavorite(makeTrack(1)));

            expect(ids(result.current.favorites)).toEqual([1]);
            expect(result.current.isFavorited(makeTrack(1))).toBe(true);
            expect(snackbarText()).toBe("Added track to favorites!");

            act(() => result.current.toggleFavorite(makeTrack(1)));

            expect(result.current.favorites).toEqual([]);
            expect(result.current.isFavorited(makeTrack(1))).toBe(false);
            expect(snackbarText()).toContain("Removed track from favorites!");
        });

        it("adds new favorites to the end", () => {
            const { result } = setup();

            act(() => result.current.toggleFavorite(makeTrack(1)));
            act(() => result.current.toggleFavorite(makeTrack(2)));

            expect(ids(result.current.favorites)).toEqual([1, 2]);
        });

        it("refuses the placeholder track", () => {
            const { result } = setup();

            act(() => result.current.toggleFavorite(PLACEHOLDER));

            expect(result.current.favorites).toEqual([]);
            expect(snackbarText()).toBe("No track loaded!\nLoad a track to add it to your favorites!");
        });
    });

    describe("playlists", () => {
        it("creates an empty playlist with a trimmed name", () => {
            const { result } = setup();

            act(() => result.current.createPlaylist("  Chill  "));

            expect(result.current.playlists).toHaveLength(1);
            expect(result.current.playlists[0]).toMatchObject({ name: "Chill", tracks: [] });
            expect(typeof result.current.playlists[0].id).toBe("string");
            expect(snackbarText()).toBe("Playlist created!\n(Chill)");
        });

        it("creates a playlist holding the given track", () => {
            const { result } = setup();

            act(() => result.current.createPlaylist("Mix", makeTrack(5)));

            expect(ids(result.current.playlists[0].tracks)).toEqual([5]);
        });

        it("gives each playlist its own id", () => {
            const { result } = setup();

            act(() => result.current.createPlaylist("A"));
            act(() => result.current.createPlaylist("B"));

            expect(result.current.playlists[0].id).not.toBe(result.current.playlists[1].id);
        });

        it("refuses to create a playlist with the placeholder track", () => {
            const { result } = setup();

            act(() => result.current.createPlaylist("Mix", PLACEHOLDER));

            expect(result.current.playlists).toEqual([]);
            expect(snackbarText()).toBe("No track loaded!\nLoad a track to create a playlist with the current track!");
        });

        it("renames only the given playlist, trimming the new name", () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("a"), makePlaylist("b")]));
            const { result } = setup();

            act(() => result.current.renamePlaylist("b", "  Road Trip "));

            expect(result.current.playlists.map((playlist) => playlist.name)).toEqual(["Playlist a", "Road Trip"]);
            expect(snackbarText()).toBe("Playlist renamed!");
        });

        it("adds a track to the given playlist once, and never the placeholder", () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("a"), makePlaylist("b")]));
            const { result } = setup();

            act(() => result.current.addToPlaylist("a", makeTrack(1)));
            act(() => result.current.addToPlaylist("a", makeTrack(1)));
            act(() => result.current.addToPlaylist("a", PLACEHOLDER));

            expect(ids(result.current.playlists[0].tracks)).toEqual([1]);
            expect(result.current.playlists[1].tracks).toEqual([]);
        });

        it("removes a track from only the given playlist", () => {
            localStorage.setItem("user_playlists", JSON.stringify([
                makePlaylist("a", makeTracks(2)),
                makePlaylist("b", makeTracks(2)),
            ]));
            const { result } = setup();

            act(() => result.current.deletePlaylistEntry("a", makeTrack(1)));

            expect(ids(result.current.playlists[0].tracks)).toEqual([2]);
            expect(ids(result.current.playlists[1].tracks)).toEqual([1, 2]);
            expect(snackbarText()).toContain("Removed track from playlist.");
        });
    });

    describe("clearing", () => {
        it.each([
            ["recents", "Recents cleared!", { recents: [] }],
            ["favorites", "Favorites cleared!", { favorites: [] }],
            ["playlists", "All playlists cleared!", { playlists: [] }],
            ["a", "Playlist cleared!", { playlists: [makePlaylist("a"), makePlaylist("b", makeTracks(3))] }],
        ])("empties only %s, and puts it back when undone", (source, message, cleared) => {
            const before = {
                recents: makeTracks(3),
                favorites: makeTracks(4),
                playlists: [makePlaylist("a", makeTracks(2)), makePlaylist("b", makeTracks(3))],
            };
            localStorage.setItem("recent_tracks", JSON.stringify(before.recents));
            localStorage.setItem("favorite_tracks", JSON.stringify(before.favorites));
            localStorage.setItem("user_playlists", JSON.stringify(before.playlists));
            const { result } = setup();

            act(() => result.current.clearList(source));
            expect(result.current).toMatchObject({ ...before, ...cleared });
            expect(snackbarText()).toContain(message);

            fireEvent.click(screen.getByText("Undo"));
            expect(result.current).toMatchObject(before);
        });
    });

    describe("deleting", () => {
        it("returns an updater that removes the track from a list", () => {
            const { result } = setup();

            let updater: (prev: TrackObject[]) => TrackObject[] = () => [];
            act(() => {
                updater = result.current.deleteEntry(result.current.recents, makeTrack(2));
            });

            expect(ids(updater(makeTracks(3)))).toEqual([1, 3]);
            expect(snackbarText()).toContain("Removed track from list.");
        });

        it("puts a deleted track back in its place, in the list it came from, when undone", () => {
            localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(3)));
            localStorage.setItem("favorite_tracks", JSON.stringify(makeTracks(4)));
            const { result } = setup();

            act(() => result.current.setRecents(result.current.deleteEntry(result.current.recents, makeTrack(2))));
            expect(ids(result.current.recents)).toEqual([1, 3]);
            fireEvent.click(screen.getByText("Undo"));
            expect(ids(result.current.recents)).toEqual([1, 2, 3]);
            expect(ids(result.current.favorites)).toEqual([1, 2, 3, 4]);

            act(() => result.current.setFavorites(result.current.deleteEntry(result.current.favorites, makeTrack(2))));
            expect(ids(result.current.favorites)).toEqual([1, 3, 4]);
            fireEvent.click(screen.getByText("Undo"));
            expect(ids(result.current.favorites)).toEqual([1, 2, 3, 4]);
            expect(ids(result.current.recents)).toEqual([1, 2, 3]);
        });

        it("returns an updater that removes the playlist", () => {
            const { result } = setup();

            let updater: (prev: Playlist[]) => Playlist[] = () => [];
            act(() => {
                updater = result.current.deletePlaylist(makePlaylist("b"));
            });

            expect(updater([makePlaylist("a"), makePlaylist("b")]).map((playlist) => playlist.id)).toEqual(["a"]);
            expect(snackbarText()).toContain("Removed playlist.");
        });

        it("puts a deleted playlist back in its place when undone", () => {
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("a"), makePlaylist("b"), makePlaylist("c")]));
            const { result } = setup();
            const playlistIds = () => result.current.playlists.map((playlist) => playlist.id);

            act(() => result.current.setPlaylists(result.current.deletePlaylist(result.current.playlists[1])));
            expect(playlistIds()).toEqual(["a", "c"]);

            fireEvent.click(screen.getByText("Undo"));
            expect(playlistIds()).toEqual(["a", "b", "c"]);
            expect(document.getElementById("snackbar")?.classList.contains("show")).toBe(false);
        });
    });

    describe("sourceOf", () => {
        it("names the recents, the favorites and a playlist by its id, and nothing else", () => {
            localStorage.setItem("recent_tracks", JSON.stringify(makeTracks(1)));
            localStorage.setItem("favorite_tracks", JSON.stringify(makeTracks(1)));
            localStorage.setItem("user_playlists", JSON.stringify([makePlaylist("p1", makeTracks(1))]));
            const { result } = setup();

            expect(result.current.sourceOf(result.current.recents)).toBe("recents");
            expect(result.current.sourceOf(result.current.favorites)).toBe("favorites");
            expect(result.current.sourceOf(result.current.playlists[0].tracks)).toBe("p1");
            expect(result.current.sourceOf(makeTracks(1))).toBeNull();
        });

        it("goes by the list itself, so a copy of a list has no source", () => {
            localStorage.setItem("favorite_tracks", JSON.stringify(makeTracks(2)));
            const { result } = setup();

            expect(result.current.sourceOf([...result.current.favorites])).toBeNull();
        });
    });
});
