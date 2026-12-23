// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { useQueue } from "../../hooks/useQueue";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { makeTrack, makeTracks } from "../fixtures";

const TRACKS = makeTracks(4);

function setup(track = TRACKS[0]) {
    return renderHook(() => useQueue(track), { wrapper: SnackbarProvider });
}

// starts a queue of Tracks 1-4 from the given source, playing the track at the given index
function setupQueue(source: string | null = "favorites", index = 0) {
    const hook = setup(TRACKS[index]);
    act(() => {
        hook.result.current.setQueue(TRACKS, source);
        hook.result.current.setCurrentTrackIndex(index);
    });
    return hook;
}

function titles(queue: { title: string }[]) {
    return queue.map((track) => track.title);
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("useQueue", () => {
    beforeEach(() => {
        localStorage.clear();
    });

    afterEach(() => {
        cleanup();
    });

    it("starts empty, at the first position and unshuffled", () => {
        const { result } = setup();

        expect(result.current.trackQueue).toEqual([]);
        expect(result.current.shuffleTrackQueue).toEqual([]);
        expect(result.current.currentTrackIndex).toBe(0);
        expect(result.current.isShuffle).toBe(false);
    });

    it("setQueue copies the list, so changing the queue leaves the list alone", () => {
        const list = makeTracks(3);
        const { result } = setup();

        act(() => result.current.setQueue(list, "recents"));

        expect(result.current.trackQueue).toEqual(list);
        expect(result.current.trackQueue).not.toBe(list);
    });

    describe("reshuffling", () => {
        it("reshuffles a new queue with the playing track first while shuffle is on", () => {
            const hook = setupQueue(null, 2);
            act(() => hook.result.current.setIsShuffle(true));

            const newQueue = makeTracks(5, 10);
            act(() => {
                hook.result.current.setQueue(newQueue, null);
                hook.result.current.setCurrentTrackIndex(3);
            });

            const shuffled = hook.result.current.shuffleTrackQueue;
            expect(shuffled[0].track_id).toBe(newQueue[3].track_id);
            expect([...titles(shuffled)].sort()).toEqual([...titles(newQueue)].sort());
            expect(hook.result.current.currentTrackIndex).toBe(0);
        });

        it("leaves the shuffle queue alone when a new queue is loaded with shuffle off", () => {
            const hook = setupQueue(null, 2);

            act(() => hook.result.current.setQueue(makeTracks(5, 10), null));

            expect(hook.result.current.shuffleTrackQueue).toEqual([]);
            expect(hook.result.current.currentTrackIndex).toBe(2);
        });

        it("keeps a saved shuffled order on the first render", () => {
            const saved = [TRACKS[2], TRACKS[0], TRACKS[3], TRACKS[1]];
            localStorage.setItem("track_queue", JSON.stringify(TRACKS));
            localStorage.setItem("shuffle_track_queue", JSON.stringify(saved));
            localStorage.setItem("is_shuffle", JSON.stringify(true));
            localStorage.setItem("current_track_index", JSON.stringify(1));

            const hook = setup(TRACKS[0]);

            expect(titles(hook.result.current.shuffleTrackQueue)).toEqual(titles(saved));
            expect(hook.result.current.currentTrackIndex).toBe(1);
        });
    });

    describe("playInQueue", () => {
        it("next puts the track right after the playing one", () => {
            const { result } = setupQueue("favorites", 1);

            act(() => result.current.playInQueue(makeTrack(9), "next"));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 9", "Track 3", "Track 4"]);
            expect(result.current.currentTrackIndex).toBe(1);
            expect(snackbarText()).toBe("Playing next:\nTrack 9\nartist9");
        });

        it("last puts the track at the end", () => {
            const { result } = setupQueue();

            act(() => result.current.playInQueue(makeTrack(9), "last"));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3", "Track 4", "Track 9"]);
            expect(snackbarText()).toBe("Playing last:\nTrack 9\nartist9");
        });

        it("moves a queued track instead of adding it twice, keeping the playing track", () => {
            const { result } = setupQueue("favorites", 2);

            act(() => result.current.playInQueue(TRACKS[0], "last"));

            expect(titles(result.current.trackQueue)).toEqual(["Track 2", "Track 3", "Track 4", "Track 1"]);
            expect(result.current.trackQueue[result.current.currentTrackIndex].title).toBe("Track 3");
        });

        it("leaves the queue alone for the playing track", () => {
            const { result } = setupQueue("favorites", 1);

            act(() => result.current.playInQueue(TRACKS[1], "next"));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3", "Track 4"]);
        });

        // the index drops to -1 then, which must not be mistaken for a track that isn't queued
        it.each([
            ["next", ["Track 9", "Track 2", "Track 3", "Track 4"]],
            ["last", ["Track 2", "Track 3", "Track 4", "Track 9"]],
        ] as const)("%s adds a new track after the first one was removed while playing", (mode, expected) => {
            const { result } = setupQueue();
            act(() => result.current.removeFromQueue(TRACKS[0]));
            expect(result.current.currentTrackIndex).toBe(-1);

            act(() => result.current.playInQueue(makeTrack(9), mode));

            expect(titles(result.current.trackQueue)).toEqual(expected);
            expect(result.current.currentTrackIndex).toBe(-1);
            expect(snackbarText()).toBe(`Playing ${mode}:\nTrack 9\nartist9`);
        });

        it("starts a queue from the playing track when there is none", () => {
            const { result } = setup(makeTrack(1));

            act(() => result.current.playInQueue(makeTrack(5), "last"));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 5"]);
            expect(result.current.currentTrackIndex).toBe(0);
            expect(snackbarText()).toBe("Added to queue:\nTrack 5\nartist5");
        });

        it("while shuffled, only changes the shuffled order", () => {
            const { result } = setupQueue();
            act(() => {
                result.current.setIsShuffle(true);
                result.current.setShuffleTrackQueue([TRACKS[0], TRACKS[3], TRACKS[2], TRACKS[1]]);
            });

            act(() => result.current.playInQueue(TRACKS[1], "next"));

            expect(titles(result.current.shuffleTrackQueue)).toEqual(["Track 1", "Track 2", "Track 4", "Track 3"]);
            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3", "Track 4"]);
        });

        it("while shuffled, next adds a new track after the playing one in both orders without reshuffling", () => {
            const { result } = setupQueue();
            act(() => {
                result.current.setIsShuffle(true);
                result.current.setShuffleTrackQueue([TRACKS[3], TRACKS[1], TRACKS[0], TRACKS[2]]);
                result.current.setCurrentTrackIndex(1);
            });

            act(() => result.current.playInQueue(makeTrack(9), "next"));

            expect(titles(result.current.shuffleTrackQueue)).toEqual(["Track 4", "Track 2", "Track 9", "Track 1", "Track 3"]);
            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 9", "Track 3", "Track 4"]);
            expect(result.current.currentTrackIndex).toBe(1);
        });

        it("while shuffled, last adds a new track to the end of both orders without reshuffling", () => {
            const { result } = setupQueue();
            act(() => {
                result.current.setIsShuffle(true);
                result.current.setShuffleTrackQueue([TRACKS[3], TRACKS[1], TRACKS[0], TRACKS[2]]);
                result.current.setCurrentTrackIndex(1);
            });

            act(() => result.current.playInQueue(makeTrack(9), "last"));

            expect(titles(result.current.shuffleTrackQueue)).toEqual(["Track 4", "Track 2", "Track 1", "Track 3", "Track 9"]);
            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3", "Track 4", "Track 9"]);
            expect(result.current.currentTrackIndex).toBe(1);
        });
    });

    describe("removeFromQueue", () => {
        it("removes the track and keeps the position on the playing track", () => {
            const { result } = setupQueue("favorites", 2);

            act(() => result.current.removeFromQueue(TRACKS[0]));

            expect(titles(result.current.trackQueue)).toEqual(["Track 2", "Track 3", "Track 4"]);
            expect(result.current.trackQueue[result.current.currentTrackIndex].title).toBe("Track 3");
        });

        it("does nothing for a track that isn't queued", () => {
            const { result } = setupQueue();

            act(() => result.current.removeFromQueue(makeTrack(9)));

            expect(result.current.trackQueue).toHaveLength(4);
        });
    });

    describe("removeFromSource", () => {
        it("removes the track when the queue came from that list", () => {
            const { result } = setupQueue("favorites");

            act(() => result.current.removeFromSource("favorites", TRACKS[3]));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3"]);
        });

        it("leaves a queue from another list alone", () => {
            const { result } = setupQueue("favorites");

            act(() => result.current.removeFromSource("recents", TRACKS[3]));

            expect(result.current.trackQueue).toHaveLength(4);
        });
    });

    describe("moveInUpNext", () => {
        it("moves a track within the tracks after the playing one", () => {
            const { result } = setupQueue("favorites", 1);

            // up next is Tracks 3 and 4, so their positions 0 and 1 swap
            act(() => result.current.moveInUpNext(1, 0));

            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 4", "Track 3"]);
            expect(result.current.currentTrackIndex).toBe(1);
        });

        it("while shuffled, only changes the shuffled order", () => {
            const { result } = setupQueue();
            act(() => {
                result.current.setIsShuffle(true);
                result.current.setShuffleTrackQueue([TRACKS[0], TRACKS[3], TRACKS[2], TRACKS[1]]);
            });

            act(() => result.current.moveInUpNext(0, 2));

            expect(titles(result.current.shuffleTrackQueue)).toEqual(["Track 1", "Track 3", "Track 2", "Track 4"]);
            expect(titles(result.current.trackQueue)).toEqual(["Track 1", "Track 2", "Track 3", "Track 4"]);
        });
    });

    describe("clearQueue", () => {
        it("empties a queue that came from the cleared list", () => {
            const { result } = setupQueue("p1", 2);

            act(() => result.current.clearQueue("p1"));

            expect(result.current.trackQueue).toEqual([]);
            expect(result.current.shuffleTrackQueue).toEqual([]);
            expect(result.current.currentTrackIndex).toBe(0);
        });

        it("leaves a queue from another list alone", () => {
            const { result } = setupQueue("p1");

            act(() => result.current.clearQueue("p2"));

            expect(result.current.trackQueue).toHaveLength(4);
        });

        it("empties any queue when no list is given, including the shuffled order", () => {
            const { result } = setupQueue("favorites", 2);
            act(() => {
                result.current.setIsShuffle(true);
                result.current.setShuffleTrackQueue([TRACKS[2], TRACKS[0], TRACKS[3], TRACKS[1]]);
            });

            act(() => result.current.clearQueue());

            expect(result.current.trackQueue).toEqual([]);
            expect(result.current.shuffleTrackQueue).toEqual([]);
            expect(result.current.currentTrackIndex).toBe(0);
        });
    });
});
