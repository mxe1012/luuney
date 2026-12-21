// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import useAudioData from "../../hooks/useAudioData";
import SnackbarProvider from "../../hooks/SnackbarContext";
import type { AudioData } from "../../types/object_types";
import { makeTrack, makeTracks } from "../fixtures";
import { makeFakeAudio, type FakeAudioState } from "../audio";

const TRACKS = makeTracks(3);

type Options = Partial<Omit<AudioData, "audioRef">> & { media?: Partial<FakeAudioState> };

function setup({ media: mediaState, ...overrides }: Options = {}) {
    const media = makeFakeAudio(mediaState);
    const params: AudioData = {
        audioRef: media.ref,
        track: TRACKS[0],
        currentTime: 0,
        tracks: TRACKS,
        shuffleTrackQueue: [],
        currentTrackIndex: 0,
        repeatMode: "off",
        isShuffle: false,
        onHandleFetch: vi.fn().mockResolvedValue(undefined),
        onIsPlaying: vi.fn(),
        onSetCurrentTrackIndex: vi.fn(),
        onSkipNext: vi.fn(),
        checkSleepTimer: vi.fn(),
        setDuration: vi.fn(),
        setCurrentTime: vi.fn(),
        setVolume: vi.fn(),
        setIsMuted: vi.fn(),
        ...overrides,
    };
    const hook = renderHook((props: AudioData) => useAudioData(props), {
        initialProps: params,
        wrapper: SnackbarProvider,
    });
    return { ...hook, ...media, params };
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("useAudioData", () => {
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    describe("loading", () => {
        it("pauses a restored track and resumes it where it was left", () => {
            const { result, state, pause, params } = setup({ currentTime: 42, media: { duration: 100 } });

            act(() => result.current.handleLoadedMetadata());

            expect(pause).toHaveBeenCalled();
            expect(state.currentTime).toBe(42);
            expect(params.setDuration).toHaveBeenCalledWith(100);
        });

        it("only restores the first track it loads", () => {
            const { result, state, pause } = setup({ currentTime: 42, media: { duration: 100 } });
            act(() => result.current.handleLoadedMetadata());
            pause.mockClear();
            state.currentTime = 0;

            act(() => result.current.handleLoadedMetadata());

            expect(pause).not.toHaveBeenCalled();
            expect(state.currentTime).toBe(0);
        });

        it("starts from the beginning when the saved position is at or past the end", () => {
            const { result, state } = setup({ currentTime: 100, media: { duration: 100 } });

            act(() => result.current.handleLoadedMetadata());

            expect(state.currentTime).toBe(0);
        });

        it("lets the first track autoplay when there was no saved track", () => {
            const { result, pause, params } = setup({ track: makeTrack(1, { url: "" }), media: { duration: 100 } });

            act(() => result.current.handleLoadedMetadata());

            expect(pause).not.toHaveBeenCalled();
            expect(params.setDuration).toHaveBeenCalledWith(100);
        });
    });

    describe("element events", () => {
        it("follows the playback position and checks the sleep timer", () => {
            const { result, audio, params } = setup({ media: { currentTime: 12.5 } });

            act(() => result.current.handleTimeUpdate());

            expect(params.setCurrentTime).toHaveBeenCalledWith(12.5);
            expect(params.checkSleepTimer).toHaveBeenCalledWith(audio);
        });

        it("follows the element's volume and mute state", () => {
            const { result, params } = setup({ media: { volume: 0.3, muted: true } });

            act(() => result.current.handleElementVolumeChange());

            expect(params.setVolume).toHaveBeenCalledWith(0.3);
            expect(params.setIsMuted).toHaveBeenCalledWith(true);
        });
    });

    describe("when a track ends", () => {
        it("plays the next track in the queue", () => {
            const { result, params } = setup({ currentTrackIndex: 0 });

            act(() => result.current.handleOnEnded());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[1].track_id);
        });

        it("follows the shuffled order while shuffled", () => {
            const shuffled = [TRACKS[2], TRACKS[0], TRACKS[1]];
            const { result, params } = setup({ isShuffle: true, shuffleTrackQueue: shuffled });

            act(() => result.current.handleOnEnded());

            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[0].track_id);
        });

        it("stops at the end of the queue with repeat off", () => {
            const { result, params } = setup({ currentTrackIndex: 2, repeatMode: "off" });

            act(() => result.current.handleOnEnded());

            expect(params.onIsPlaying).toHaveBeenCalledWith(false);
            expect(params.onHandleFetch).not.toHaveBeenCalled();
        });

        it("starts the queue again with repeat all", () => {
            const { result, params } = setup({ currentTrackIndex: 2, repeatMode: "all" });

            act(() => result.current.handleOnEnded());

            expect(params.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
            expect(params.onHandleFetch).toHaveBeenCalledWith(TRACKS[0].track_id);
        });

        it("replays a single track with repeat all", () => {
            const { result, play, params } = setup({ tracks: [TRACKS[0]], repeatMode: "all" });

            act(() => result.current.handleOnEnded());

            expect(params.setCurrentTime).toHaveBeenCalledWith(0);
            expect(play).toHaveBeenCalled();
            expect(params.onHandleFetch).not.toHaveBeenCalled();
        });
    });

    describe("stream errors", () => {
        const fallbackUrl = (id: number) => `https://api.audius.co/v1/tracks/${id}/stream`;

        beforeEach(() => {
            vi.useFakeTimers();
        });

        // the track's own stream already failed, so the next error comes from the fallback
        function failOnFallback(audio: HTMLAudioElement, id = TRACKS[0].track_id) {
            audio.src = fallbackUrl(id);
        }

        it("switches to the fallback stream, resuming where playback stopped", () => {
            const { result, audio, params } = setup({ media: { currentTime: 30 } });
            audio.src = TRACKS[0].url;

            act(() => result.current.handleError());

            expect(audio.src).toBe(`${fallbackUrl(TRACKS[0].track_id)}#t=30`);
            expect(params.onSkipNext).not.toHaveBeenCalled();
        });

        it("switches to the fallback stream from the start when nothing has played", () => {
            const { result, audio } = setup();
            audio.src = TRACKS[0].url;

            act(() => result.current.handleError());

            expect(audio.src).toBe(fallbackUrl(TRACKS[0].track_id));
        });

        it("skips to the next track once the fallback fails too", () => {
            const { result, audio, params } = setup();
            failOnFallback(audio);

            act(() => result.current.handleError());

            expect(snackbarText()).toBe(`Couldn't play:\n${TRACKS[0].title}\nSkipping...`);
            expect(params.onSkipNext).not.toHaveBeenCalled();

            act(() => vi.advanceTimersByTime(1500));
            expect(params.onSkipNext).toHaveBeenCalledTimes(1);
        });

        it("stops when the only track in the queue fails", () => {
            const { result, audio, params } = setup({ tracks: [TRACKS[0]] });
            failOnFallback(audio);

            act(() => result.current.handleError());

            expect(params.onIsPlaying).toHaveBeenCalledWith(false);
            expect(snackbarText()).toBe(`Couldn't play:\n${TRACKS[0].title}`);
            act(() => vi.advanceTimersByTime(1500));
            expect(params.onSkipNext).not.toHaveBeenCalled();
        });

        it("stops once every track in the queue has failed in a row", () => {
            const { result, audio, params } = setup();

            for (let i = 0; i < TRACKS.length; i++) {
                failOnFallback(audio);
                act(() => result.current.handleError());
            }

            expect(params.onIsPlaying).toHaveBeenCalledWith(false);
            expect(snackbarText()).toBe("Couldn't play any track in the queue.");
        });

        it("starts counting failures again once a track plays", () => {
            const { result, audio, params } = setup();

            for (let i = 0; i < TRACKS.length - 1; i++) {
                failOnFallback(audio);
                act(() => result.current.handleError());
            }
            act(() => result.current.handlePlaying());
            failOnFallback(audio);
            act(() => result.current.handleError());

            expect(params.onIsPlaying).not.toHaveBeenCalledWith(false);
            expect(snackbarText()).toBe(`Couldn't play:\n${TRACKS[0].title}\nSkipping...`);
        });

        it("cancels a pending skip when the track changes", () => {
            const { result, audio, params, rerender } = setup();
            failOnFallback(audio);
            act(() => result.current.handleError());

            rerender({ ...params, track: TRACKS[2] });
            act(() => vi.advanceTimersByTime(1500));

            expect(params.onSkipNext).not.toHaveBeenCalled();
        });
    });
});
