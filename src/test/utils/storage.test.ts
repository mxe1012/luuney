// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from "vitest";
import { STORAGE_KEYS, clearAllData, clearQueue, clearCurrentTrack, clearRecents, clearFavorites, clearPlaylists, exportData, parseImport, importData } from "../../utils/storage";

// key names are written out here on purpose, so renaming one by accident fails a test
const QUEUE_KEYS = ["track_queue", "shuffle_track_queue", "queue_source"];
const CURRENT_TRACK_KEYS = ["current_track", "current_track_index", "current_track_time"];

// fills every key Luuney saves, with the queue started from the given source
function seed(queueSource: string | null = null) {
    localStorage.setItem("current_track", JSON.stringify({ track_id: 1, title: "Track 1" }));
    localStorage.setItem("current_track_index", "2");
    localStorage.setItem("current_track_time", "42");
    localStorage.setItem("track_queue", JSON.stringify([{ track_id: 1 }, { track_id: 2 }]));
    localStorage.setItem("shuffle_track_queue", JSON.stringify([{ track_id: 2 }, { track_id: 1 }]));
    localStorage.setItem("queue_source", JSON.stringify(queueSource));
    localStorage.setItem("is_shuffle", "true");
    localStorage.setItem("recent_tracks", JSON.stringify([{ track_id: 3 }]));
    localStorage.setItem("favorite_tracks", JSON.stringify([{ track_id: 4 }]));
    localStorage.setItem("user_playlists", JSON.stringify([{ id: "p1", name: "Chill", tracks: [] }]));
    localStorage.setItem("repeat_mode", JSON.stringify("all"));
    localStorage.setItem("user_volume", "0.5");
    localStorage.setItem("user_theme", JSON.stringify("dawn"));
    localStorage.setItem("equalizer_gains", JSON.stringify([3, 2, 1, 0, 0, 0, 0, 1, 2, 3]));
}

function keys() {
    return Object.keys(localStorage).sort();
}

function allKeysExcept(removed: string[]) {
    return Object.values(STORAGE_KEYS).filter(key => !removed.includes(key)).sort();
}

describe("storage", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    describe("STORAGE_KEYS", () => {
        it("keeps the key names saved data is stored under", () => {
            expect(STORAGE_KEYS).toEqual({
                currentTrack: "current_track",
                currentTrackIndex: "current_track_index",
                currentTrackTime: "current_track_time",
                trackQueue: "track_queue",
                shuffleTrackQueue: "shuffle_track_queue",
                queueSource: "queue_source",
                isShuffle: "is_shuffle",
                recentTracks: "recent_tracks",
                favoriteTracks: "favorite_tracks",
                userPlaylists: "user_playlists",
                repeatMode: "repeat_mode",
                userVolume: "user_volume",
                userTheme: "user_theme",
                equalizerGains: "equalizer_gains",
            });
        });
    });

    describe("clearAllData", () => {
        it("removes every key Luuney saves", () => {
            seed("favorites");

            clearAllData();

            expect(keys()).toEqual([]);
        });

        it("leaves keys that don't belong to Luuney alone", () => {
            seed();
            localStorage.setItem("another_app_setting", "keep me");

            clearAllData();

            expect(keys()).toEqual(["another_app_setting"]);
            expect(localStorage.getItem("another_app_setting")).toBe("keep me");
        });
    });

    describe("clearQueue", () => {
        it("removes the queue's keys and nothing else", () => {
            seed("favorites");

            clearQueue();

            expect(keys()).toEqual(allKeysExcept(QUEUE_KEYS));
        });
    });

    describe("clearCurrentTrack", () => {
        it("removes the current track's keys and nothing else", () => {
            seed();

            clearCurrentTrack();

            expect(keys()).toEqual(allKeysExcept(CURRENT_TRACK_KEYS));
        });
    });

    describe("clearRecents", () => {
        it("removes recents and a queue started from them", () => {
            seed("recents");

            clearRecents();

            expect(keys()).toEqual(allKeysExcept(["recent_tracks", ...QUEUE_KEYS]));
        });

        it("keeps a queue started from another list", () => {
            seed("favorites");

            clearRecents();

            expect(keys()).toEqual(allKeysExcept(["recent_tracks"]));
        });

        it("keeps a queue with no source", () => {
            seed(null);

            clearRecents();

            expect(keys()).toEqual(allKeysExcept(["recent_tracks"]));
        });
    });

    describe("clearFavorites", () => {
        it("removes favorites and a queue started from them", () => {
            seed("favorites");

            clearFavorites();

            expect(keys()).toEqual(allKeysExcept(["favorite_tracks", ...QUEUE_KEYS]));
        });

        it("keeps a queue started from another list", () => {
            seed("recents");

            clearFavorites();

            expect(keys()).toEqual(allKeysExcept(["favorite_tracks"]));
        });
    });

    describe("clearPlaylists", () => {
        it("removes playlists and a queue started from one", () => {
            seed("p1");

            clearPlaylists();

            expect(keys()).toEqual(allKeysExcept(["user_playlists", ...QUEUE_KEYS]));
        });

        it.each(["recents", "favorites", null])("keeps a queue whose source is %s", (source) => {
            seed(source);

            clearPlaylists();

            expect(keys()).toEqual(allKeysExcept(["user_playlists"]));
        });

        it("treats an unreadable queue source as no source", () => {
            seed();
            localStorage.setItem("queue_source", "{oops");

            expect(() => clearPlaylists()).not.toThrow();
            expect(keys()).toEqual(allKeysExcept(["user_playlists"]));
        });
    });

    describe("exportData", () => {
        it("includes every key with its stored string, unchanged", () => {
            seed("favorites");

            const exported = JSON.parse(exportData());

            expect(Object.keys(exported).sort()).toEqual(keys());
            Object.keys(localStorage).forEach(key => expect(exported[key]).toBe(localStorage.getItem(key)));
        });

        it("leaves out keys that don't belong to Luuney", () => {
            seed();
            localStorage.setItem("another_app_setting", "keep me");

            expect(JSON.parse(exportData())).not.toHaveProperty("another_app_setting");
        });

        it("exports an empty object when nothing is saved", () => {
            expect(JSON.parse(exportData())).toEqual({});
        });
    });

    describe("parseImport", () => {
        it("returns the saved keys from an export", () => {
            seed();

            expect(parseImport(exportData())).toEqual(Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)])));
        });

        it.each([
            ["broken JSON", "{oops"],
            ["an array", "[1, 2]"],
            ["null", "null"],
            ["a number", "5"],
            ["an object with a non-string value", JSON.stringify({ user_volume: 0.5 })],
            ["an empty object", "{}"],
            ["an object with none of Luuney's keys", JSON.stringify({ another_app_setting: "x" })],
        ])("throws on %s", (_, text) => {
            expect(() => parseImport(text)).toThrow();
        });
    });

    describe("importData", () => {
        it("replaces everything saved with the imported keys", () => {
            seed();

            importData({ favorite_tracks: "[]", user_volume: "0.2" });

            expect(keys()).toEqual(["favorite_tracks", "user_volume"]);
            expect(localStorage.getItem("user_volume")).toBe("0.2");
        });

        it("leaves keys that don't belong to Luuney alone", () => {
            seed();
            localStorage.setItem("another_app_setting", "keep me");

            importData({ user_volume: "0.2" });

            expect(keys()).toEqual(["another_app_setting", "user_volume"]);
        });

        it("ignores keys in the file that don't belong to Luuney", () => {
            importData({ user_volume: "0.2", another_app_setting: "from the file" });

            expect(keys()).toEqual(["user_volume"]);
        });

        it("puts back exactly what was exported", () => {
            seed("p1");
            const exported = exportData();
            const before = Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)]));
            localStorage.clear();

            importData(parseImport(exported));

            expect(Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)]))).toEqual(before);
        });
    });
});
