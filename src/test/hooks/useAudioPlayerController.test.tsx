// @vitest-environment jsdom
import type { ChangeEvent } from "react";
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import useAudioPlayerController from "../../hooks/useAudioPlayerController";
import SnackbarProvider from "../../hooks/SnackbarContext";
import type { AudioPlayerControllerParams } from "../../types/object_types";
import { makeTrack, makeTracks } from "../fixtures";
import { makeFakeAudio, type FakeAudioState } from "../audio";

const TRACKS = makeTracks(4);

type Options = Partial<Omit<AudioPlayerControllerParams, "audioRef">> & { media?: Partial<FakeAudioState> };

function setup({ media: mediaState, ...overrides }: Options = {}) {
    const media = makeFakeAudio(mediaState);
    const params: AudioPlayerControllerParams = {
        audioRef: media.ref,
        track: TRACKS[0],
        currentTime: 0,
        duration: 100,
        tracks: TRACKS,
        shuffleTrackQueue: [],
        currentTrackIndex: 0,
        repeatMode: "off",
        isShuffle: false,
        isMuted: false,
        onHandleFetch: vi.fn().mockResolvedValue(undefined),
        onSetCurrentTrackIndex: vi.fn(),
        setCurrentTime: vi.fn(),
        setRepeatMode: vi.fn(),
        onSetIsShuffle: vi.fn(),
        onSetTrackQueue: vi.fn(),
        onSetShuffleTrackQueue: vi.fn(),
        ...overrides,
    };
    const hook = renderHook(() => useAudioPlayerController(params), { wrapper: SnackbarProvider });
    return { ...hook, ...media, params };
}

// the slider handlers only read the input's value
function inputEvent(value: number) {
    return { target: { value: String(value) } } as ChangeEvent<HTMLInputElement>;
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("useAudioPlayerController", () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    describe("repeat", () => {
        it.each([
            ["off", "one"],
            ["one", "all"],
            ["all", "off"],
        ] as const)("cycles from %s to %s", (from, to) => {
            const { result, params } = setup({ repeatMode: from });

            act(() => result.current.cycleRepeatMode());

            expect(params.setRepeatMode).toHaveBeenCalledWith(to);
            expect(snackbarText()).toBe(`Repeat, ${to}`);
        });
    });

    describe("shuffle", () => {
        it("shuffles the queue with the playing track first", () => {
            const { result, params } = setup({ currentTrackIndex: 2 });

            act(() => result.current.handleShuffle());

            expect(params.onSetIsShuffle).toHaveBeenCalledWith(true);
            const shuffled = vi.mocked(params.onSetShuffleTrackQueue).mock.calls[0][0] as typeof TRACKS;
            expect(shuffled[0]).toBe(TRACKS[2]);
            expect(shuffled).toHaveLength(TRACKS.length);
            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
            expect(snackbarText()).toBe("Shuffle Enabled!");
        });

        it("goes back to the original order at the playing track", () => {
            const shuffled = [TRACKS[3], TRACKS[1], TRACKS[0], TRACKS[2]];
            const { result, params } = setup({ isShuffle: true, shuffleTrackQueue: shuffled, currentTrackIndex: 1 });

            act(() => result.current.handleShuffle());

            expect(params.onSetIsShuffle).toHaveBeenCalledWith(false);
            expect(params.onSetTrackQueue).toHaveBeenCalledWith(TRACKS);
            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
            expect(snackbarText()).toBe("Shuffle Disabled!");
        });

        it("drops tracks removed while shuffled from the original order", () => {
            const shuffled = [TRACKS[3], TRACKS[0]];
            const { result, params } = setup({ isShuffle: true, shuffleTrackQueue: shuffled, currentTrackIndex: 0 });

            act(() => result.current.handleShuffle());

            expect(params.onSetTrackQueue).toHaveBeenCalledWith([TRACKS[0], TRACKS[3]]);
            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
        });
    });

    describe("play and pause", () => {
        it("plays a paused track", async () => {
            const { result, play } = setup({ media: { paused: true } });

            await act(() => result.current.handleTogglePlay());

            expect(play).toHaveBeenCalled();
        });

        it("pauses a playing track", async () => {
            const { result, pause } = setup({ media: { paused: false } });

            await act(() => result.current.handleTogglePlay());

            expect(pause).toHaveBeenCalled();
        });

        it("says so when playback fails", async () => {
            vi.spyOn(console, "error").mockImplementation(() => {});
            const { result, play } = setup();
            play.mockRejectedValueOnce(new Error("NotAllowedError"));

            await act(() => result.current.handleTogglePlay());

            expect(snackbarText()).toBe("Playback failed!");
        });

        it("loads the queue's current track in place of the placeholder", async () => {
            const { result, play, params } = setup({ track: makeTrack(-1, { url: "" }), currentTrackIndex: 2 });

            await act(() => result.current.handleTogglePlay());

            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[2]);
            expect(play).not.toHaveBeenCalled();
        });

        it("asks for a track when there is nothing to play", async () => {
            const { result, params } = setup({ track: makeTrack(-1, { url: "" }), tracks: [] });

            await act(() => result.current.handleTogglePlay());

            expect(params.onHandleFetch).not.toHaveBeenCalled();
            expect(snackbarText()).toBe("No track loaded!\nPlay a track to get started!");
        });
    });

    describe("seeking", () => {
        it("seeks to the slider's position", () => {
            const { result, state, params } = setup();

            act(() => result.current.handleSeek(inputEvent(42)));

            expect(state.currentTime).toBe(42);
            expect(params.setCurrentTime).toHaveBeenCalledWith(42);
        });

        it("seeks to a given time", () => {
            const { result, state, params } = setup();

            act(() => result.current.handleSeekTo(30));

            expect(state.currentTime).toBe(30);
            expect(params.setCurrentTime).toHaveBeenCalledWith(30);
        });

        it("fast-forwards 10 seconds, stopping at the end", () => {
            const { result, state, params } = setup({ duration: 100, media: { currentTime: 95 } });

            act(() => result.current.handleFastForward());

            expect(state.currentTime).toBe(105);
            expect(params.setCurrentTime).toHaveBeenCalledWith(100);
        });

        it("rewinds 10 seconds, stopping at the start", () => {
            const { result, params } = setup({ media: { currentTime: 25 } });

            act(() => result.current.handleRewind());
            expect(params.setCurrentTime).toHaveBeenLastCalledWith(15);

            const near = setup({ media: { currentTime: 4 } });
            act(() => near.result.current.handleRewind());
            expect(near.params.setCurrentTime).toHaveBeenLastCalledWith(0);
        });
    });

    describe("skipping", () => {
        it("plays the next track", () => {
            const { result, params } = setup({ currentTrackIndex: 1 });

            act(() => result.current.handleSkipNext());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(2);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[2]);
        });

        it.each(["all", "one"] as const)("wraps from the last track to the first when repeat is %s", (repeatMode) => {
            const { result, params } = setup({ currentTrackIndex: 3, repeatMode });

            act(() => result.current.handleSkipNext());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[0]);
        });

        it("stops at the last track when repeat is off", () => {
            const { result, params } = setup({ currentTrackIndex: 3 });

            act(() => result.current.handleSkipNext());

            expect(params.onSetCurrentTrackIndex).not.toHaveBeenCalled();
            expect(params.onHandleFetch).not.toHaveBeenCalled();
            expect(snackbarText()).toBe("End of the queue reached!");
        });

        // removing the first track while it plays leaves the index at -1, just before the tracks that remain
        it("plays the only track left after the playing one was removed", () => {
            const { result, params } = setup({ tracks: [TRACKS[1]], currentTrackIndex: -1 });

            act(() => result.current.handleSkipNext());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[1]);
        });

        it("plays nothing when the playing track was removed and none are left", () => {
            const { result, params } = setup({ tracks: [], currentTrackIndex: -1 });

            act(() => result.current.handleSkipNext());

            expect(params.onHandleFetch).not.toHaveBeenCalled();
            expect(snackbarText()).toBe("No other tracks in the queue!");
        });

        it("follows the shuffled order while shuffled", () => {
            const shuffled = [TRACKS[2], TRACKS[0], TRACKS[3], TRACKS[1]];
            const { result, params } = setup({ isShuffle: true, shuffleTrackQueue: shuffled, currentTrackIndex: 0 });

            act(() => result.current.handleSkipNext());

            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[0]);
        });

        it.each(["handleSkipNext", "handleSkipPrev"] as const)("has nothing to skip to with a single track (%s)", (skip) => {
            const { result, params } = setup({ tracks: [TRACKS[0]] });

            act(() => result.current[skip]());

            expect(params.onHandleFetch).not.toHaveBeenCalled();
            expect(snackbarText()).toBe("No other tracks in the queue!");
        });

        it("restarts the track after the first 3 seconds", () => {
            const { result, state, params } = setup({ currentTrackIndex: 2, currentTime: 10, media: { currentTime: 10 } });

            act(() => result.current.handleSkipPrev());

            expect(state.currentTime).toBe(0);
            expect(params.setCurrentTime).toHaveBeenCalledWith(0);
            expect(params.onHandleFetch).not.toHaveBeenCalled();
        });

        it("goes back a track within the first 3 seconds", () => {
            const { result, params } = setup({ currentTrackIndex: 2, currentTime: 2 });

            act(() => result.current.handleSkipPrev());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[1]);
        });

        it.each(["all", "one"] as const)("wraps from the first track to the last when repeat is %s", (repeatMode) => {
            const { result, params } = setup({ currentTrackIndex: 0, currentTime: 1, repeatMode });

            act(() => result.current.handleSkipPrev());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(3);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[3]);
        });

        it.each([
            ["at the first track", 0],
            ["after the first track was removed while playing", -1],
        ])("stops %s when repeat is off", (_, currentTrackIndex) => {
            const { result, params } = setup({ currentTrackIndex, currentTime: 1 });

            act(() => result.current.handleSkipPrev());

            expect(params.onSetCurrentTrackIndex).not.toHaveBeenCalled();
            expect(params.onHandleFetch).not.toHaveBeenCalled();
            expect(snackbarText()).toBe("Start of the queue reached!");
        });

        it("jumps ahead in the queue by the given number of tracks", () => {
            const { result, params } = setup({ currentTrackIndex: 0 });

            act(() => result.current.handleQueueShortcut(3));

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(3);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[3]);
        });

        it("ignores a jump past the end of the queue", () => {
            const { result, params } = setup({ currentTrackIndex: 2 });

            act(() => result.current.handleQueueShortcut(5));

            expect(params.onHandleFetch).not.toHaveBeenCalled();
        });
    });

    describe("volume", () => {
        it("sets the slider's volume and unmutes", () => {
            const { result, state } = setup({ media: { muted: true } });

            act(() => result.current.handleVolumeChange(inputEvent(0.4)));

            expect(state.volume).toBe(0.4);
            expect(state.muted).toBe(false);
            expect(snackbarText()).toBe("Volume: 40");
        });

        it("stays muted when the slider goes to zero", () => {
            const { result, state } = setup({ media: { muted: true } });

            act(() => result.current.handleVolumeChange(inputEvent(0)));

            expect(state.muted).toBe(true);
        });

        it("changes the volume by a step from the keyboard, rounded", () => {
            const { result, state } = setup({ media: { volume: 0.5 } });

            act(() => result.current.handleShortcutVolumeChange(0.1));

            expect(state.volume).toBe(0.6);
            expect(snackbarText()).toBe("Volume: 60");
        });

        it.each([
            [0.95, 0.1, 1],
            [0.05, -0.1, 0],
        ])("keeps the keyboard volume between 0 and 1 (%s by %s)", (start, delta, expected) => {
            const { result, state } = setup({ media: { volume: start } });

            act(() => result.current.handleShortcutVolumeChange(delta));

            expect(state.volume).toBe(expected);
        });

        it("mutes", () => {
            const { result, state } = setup({ isMuted: false });

            act(() => result.current.handleToggleMute());

            expect(state.muted).toBe(true);
            expect(snackbarText()).toBe("Audio muted!");
        });

        it("unmutes at half volume when the volume was at zero", () => {
            const { result, state } = setup({ isMuted: true, media: { muted: true, volume: 0 } });

            act(() => result.current.handleToggleMute());

            expect(state.muted).toBe(false);
            expect(state.volume).toBe(0.5);
            expect(snackbarText()).toBe("Audio unmuted!");
        });
    });
});
