// @vitest-environment jsdom
import { useState } from "react";
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { describe, it, expect, afterEach, vi, beforeEach } from "vitest";
import AudioPlayer from "../../../ui/dashboard_components/AudioPlayer";
import { makeLibrary, withLibrary } from "../../library";
import { LibraryContext } from "../../../hooks/LibraryContext";
import type { TrackObject } from "../../../types/object_types";
import type { AudioPlayerProps } from "../../../types/prop_types";
import { makeTrack, makeTracks } from "../../fixtures";

// Web Audio / canvas are covered by Visualizer's own tests.
vi.mock("../../../ui/dashboard_components/audioplayer_components/Visualizer", () => ({ default: () => <div data-testid="visualizer" /> }));
vi.mock("../../../ui/dashboard_components/audioplayer_components/Equalizer", () => ({ default: () => <div data-testid="equalizer" /> }));

type Spies = {
    onSetCurrentTrackIndex: ReturnType<typeof vi.fn<(i: number) => void>>;
    onIsPlaying: ReturnType<typeof vi.fn<(v: boolean) => void>>;
    onHandleFetch: ReturnType<typeof vi.fn<(track: TrackObject) => Promise<void>>>;
    onSetTrackQueue: ReturnType<typeof vi.fn<(queue: TrackObject[]) => void>>;
};

type HarnessProps = Partial<Omit<AudioPlayerProps, "currentTrackIndex" | "isPlaying" | "isShuffle" | "onSetIsShuffle" | "shuffleTrackQueue" | "onSetShuffleTrackQueue" | "onSetTrackQueue">> & {
    initialIndex?: number;
    spies: Spies;
};

// Owns currentTrackIndex / isPlaying / shuffle state the way Dashboard does so
// changes made by the player (shuffle, track end) feed back into it.
// The index, play state and fetch reach the player through LibraryContext, as they do from Dashboard.
function Harness({ initialIndex = 0, spies, ...rest }: HarnessProps) {
    const [index, setIndex] = useState(initialIndex);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isShuffle, setIsShuffle] = useState(false);
    const [shuffleTrackQueue, setShuffleTrackQueue] = useState<TrackObject[]>([]);
    const tracks = rest.tracks ?? [];

    const library = makeLibrary({
        onSetCurrentTrackIndex: (v) => {
            const next = typeof v === "function" ? v(index) : v;
            spies.onSetCurrentTrackIndex(next);
            setIndex(next);
        },
        onIsPlaying: (v) => {
            const next = typeof v === "function" ? v(isPlaying) : v;
            spies.onIsPlaying(next);
            setIsPlaying(next);
        },
        onHandleFetch: spies.onHandleFetch,
    });

    return (
        <LibraryContext value={library}>
            <AudioPlayer
                track={tracks[index] ?? makeTrack(1)}
                tracks={tracks}
                isFavorited={false}
                onRemoveFromQueue={vi.fn()}
                onMoveInUpNext={vi.fn()}
                onClearQueue={vi.fn()}
                {...rest}
                currentTrackIndex={index}
                isPlaying={isPlaying}
                isShuffle={isShuffle}
                onSetIsShuffle={setIsShuffle}
                shuffleTrackQueue={shuffleTrackQueue}
                onSetShuffleTrackQueue={setShuffleTrackQueue}
                onSetTrackQueue={(v) => spies.onSetTrackQueue(typeof v === "function" ? v(tracks) : v)}
            />
        </LibraryContext>
    );
}

// jsdom does not implement media playback, so give the <audio> element a
// small controllable fake for the properties the player reads and writes.
function fakeMedia(audio: HTMLAudioElement) {
    const state = { paused: true, currentTime: 0, duration: 0, volume: 1, muted: false };

    Object.defineProperties(audio, {
        paused: { configurable: true, get: () => state.paused },
        currentTime: { configurable: true, get: () => state.currentTime, set: (v: number) => (state.currentTime = v) },
        duration: { configurable: true, get: () => state.duration },
        volume: { configurable: true, get: () => state.volume, set: (v: number) => (state.volume = v) },
        muted: { configurable: true, get: () => state.muted, set: (v: boolean) => (state.muted = v) },
    });

    const play = vi.fn(async () => {
        state.paused = false;
    });
    const pause = vi.fn(() => {
        state.paused = true;
    });
    audio.play = play;
    audio.pause = pause;

    return { state, play, pause };
}

function setup(props: Partial<HarnessProps> = {}) {
    const spies: Spies = {
        onSetCurrentTrackIndex: vi.fn(),
        onIsPlaying: vi.fn(),
        onHandleFetch: vi.fn().mockResolvedValue(undefined),
        onSetTrackQueue: vi.fn(),
    };
    const utils = render(<Harness spies={spies} {...props} />, { wrapper: withLibrary(makeLibrary()) });
    const audio = utils.container.querySelector("audio") as HTMLAudioElement;
    const media = fakeMedia(audio);
    return { ...utils, spies, audio, media };
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

// The main and mini players render the same controls; use the main one.
function mainButton(name: string) {
    return screen.getAllByRole("button", { name })[0];
}

function mainSlider(label: string) {
    return screen.getAllByLabelText(label)[0] as HTMLInputElement;
}

describe("AudioPlayer", () => {
    beforeEach(() => {
        // volume, shuffle and repeat are saved, so each test starts from the defaults
        localStorage.clear();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    describe("audio element", () => {
        it("streams the current track's url and autoplays", () => {
            const { audio } = setup({ tracks: [makeTrack(1)] });

            expect(audio.getAttribute("src")).toBe("https://example.com/stream/1");
            expect(audio.autoplay).toBe(true);
        });

        it("omits src when the track has no url", () => {
            const { audio } = setup({ tracks: [makeTrack(1, { url: "" })] });

            expect(audio.hasAttribute("src")).toBe(false);
        });

        it("reports play and pause events through onIsPlaying", () => {
            const { audio, spies } = setup({ tracks: [makeTrack(1)] });

            fireEvent.play(audio);
            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(true);

            fireEvent.pause(audio);
            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(false);
        });

        it("shows duration after loading and the current time on timeupdate", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });

            media.state.duration = 200;
            fireEvent.loadedData(audio);
            media.state.currentTime = 65;
            fireEvent.timeUpdate(audio);

            expect(screen.getByText("3:20")).toBeTruthy();
            expect(screen.getByText("1:05")).toBeTruthy();
            expect(mainSlider("Seek").style.getPropertyValue("--progress")).toBe("32.5%");
        });
    });

    describe("play / pause", () => {
        it("plays when paused", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            await act(async () => {
                fireEvent.click(mainButton("Play"));
            });

            expect(media.play).toHaveBeenCalledTimes(1);
        });

        it("pauses when playing", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.paused = false;

            await act(async () => {
                fireEvent.click(mainButton("Play"));
            });

            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(media.play).not.toHaveBeenCalled();
        });

        it("shows a snackbar when playback is rejected", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.play.mockRejectedValueOnce(new Error("NotAllowedError"));

            await act(async () => {
                fireEvent.click(mainButton("Play"));
            });

            expect(snackbarText()).toBe("Playback failed!");
        });

        it("the button label follows the element's play state", () => {
            const { audio } = setup({ tracks: [makeTrack(1)] });

            fireEvent.play(audio);

            expect(screen.getAllByRole("button", { name: "Pause" })).toHaveLength(2);
        });
    });

    describe("resuming the saved track", () => {
        it("pauses the track loaded at startup and resumes it at the saved position", () => {
            localStorage.setItem("current_track_time", "40");
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            media.state.duration = 200;

            fireEvent.loadedData(audio);

            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(media.state.currentTime).toBe(40);
        });

        it("starts from the beginning when the saved position is at or past the end", () => {
            localStorage.setItem("current_track_time", "200");
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            media.state.duration = 200;

            fireEvent.loadedData(audio);

            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(media.state.currentTime).toBe(0);
        });

        it("only applies to the first track that loads", () => {
            localStorage.setItem("current_track_time", "40");
            const { audio, media } = setup({ tracks: makeTracks(2) });
            media.state.duration = 200;
            fireEvent.loadedData(audio);

            media.state.currentTime = 0;
            fireEvent.loadedData(audio);

            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(media.state.currentTime).toBe(0);
        });

        it("does not pause the first track picked when no track was loaded at startup", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1, { url: "" })] });
            media.state.duration = 200;

            fireEvent.loadedData(audio);

            expect(media.pause).not.toHaveBeenCalled();
        });

        it("saves the playback position", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });

            media.state.currentTime = 75;
            fireEvent.timeUpdate(audio);

            expect(localStorage.getItem("current_track_time")).toBe("75");
        });
    });

    describe("seeking", () => {
        it("seeks the audio element via the slider", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            // The slider's max is the duration, so load one first.
            media.state.duration = 100;
            fireEvent.loadedData(audio);

            fireEvent.change(mainSlider("Seek"), { target: { value: "42" } });

            expect(media.state.currentTime).toBe(42);
        });

        it("fast forward skips 10s and the display is capped at the duration", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            media.state.duration = 100;
            fireEvent.loadedData(audio);
            media.state.currentTime = 95;

            fireEvent.click(mainButton("Fast Forward"));

            expect(media.state.currentTime).toBe(105);
            expect(screen.getAllByText("1:40")).toHaveLength(2); // current time == duration
        });

        it("rewind goes back 10s and the display is floored at 0", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.currentTime = 4;

            fireEvent.click(mainButton("Rewind"));

            expect(media.state.currentTime).toBe(-6);
            expect(screen.getAllByText("0:00").length).toBeGreaterThan(0);
        });
    });

    describe("volume", () => {
        it("sets the element volume and reports it", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            fireEvent.change(mainSlider("Volume"), { target: { value: "0.5" } });

            expect(media.state.volume).toBe(0.5);
            expect(snackbarText()).toBe("Volume: 50");
        });

        it("raising the volume unmutes", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.muted = true;

            fireEvent.change(mainSlider("Volume"), { target: { value: "0.3" } });

            expect(media.state.muted).toBe(false);
        });

        it("toggles mute on the element", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });

            fireEvent.click(mainButton("Mute"));
            expect(media.state.muted).toBe(true);
            expect(snackbarText()).toBe("Audio muted!");

            // The UI updates from the element's volumechange event.
            fireEvent.volumeChange(audio);
            expect(screen.getAllByRole("button", { name: "Unmute" })).toHaveLength(2);
            expect(mainSlider("Volume").value).toBe("0");

            fireEvent.click(mainButton("Unmute"));
            expect(media.state.muted).toBe(false);
            expect(snackbarText()).toBe("Audio unmuted!");
        });

        it("restores the saved volume on the slider and the element", () => {
            localStorage.setItem("user_volume", "0.3");
            const spies = { onSetCurrentTrackIndex: vi.fn(), onIsPlaying: vi.fn(), onHandleFetch: vi.fn().mockResolvedValue(undefined), onSetTrackQueue: vi.fn() };
            const { container } = render(<Harness spies={spies} tracks={[makeTrack(1)]} />, { wrapper: withLibrary(makeLibrary()) });

            expect(mainSlider("Volume").value).toBe("0.3");
            expect((container.querySelector("audio") as HTMLAudioElement).volume).toBe(0.3);
        });

        it("saves the volume", () => {
            const { audio } = setup({ tracks: [makeTrack(1)] });

            fireEvent.change(mainSlider("Volume"), { target: { value: "0.4" } });
            // the saved volume updates from the element's volumechange event
            fireEvent.volumeChange(audio);

            expect(localStorage.getItem("user_volume")).toBe("0.4");
        });

        it("unmuting from volume 0 restores a usable volume", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.muted = true;
            media.state.volume = 0;

            fireEvent.click(mainButton("Mute"));

            expect(media.state.volume).toBe(0.5);
            expect(media.state.muted).toBe(false);
        });
    });

    describe("repeat", () => {
        it("restores and saves the repeat mode", () => {
            localStorage.setItem("repeat_mode", JSON.stringify("one"));
            const { audio } = setup({ tracks: [makeTrack(1)] });

            expect(audio.loop).toBe(true);
            expect(mainButton("Repeat one")).toBeTruthy();

            fireEvent.click(mainButton("Repeat one"));

            expect(localStorage.getItem("repeat_mode")).toBe(JSON.stringify("all"));
        });

        it("cycles off → one → all → off", () => {
            const { audio } = setup({ tracks: [makeTrack(1)] });

            expect(audio.loop).toBe(false);

            fireEvent.click(mainButton("Repeat off"));
            expect(snackbarText()).toBe("Repeat, one");
            expect(audio.loop).toBe(true);

            fireEvent.click(mainButton("Repeat one"));
            expect(snackbarText()).toBe("Repeat, all");
            expect(audio.loop).toBe(false);

            fireEvent.click(mainButton("Repeat all"));
            expect(snackbarText()).toBe("Repeat, off");
            // Only the main player has this control.
            expect(screen.getAllByRole("button", { name: "Repeat off" })).toHaveLength(1);
        });
    });

    describe("when a track ends", () => {
        it("plays the next track in the queue", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            fireEvent.ended(audio);

            expect(spies.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
            expect(spies.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 2 }));
        });

        it("stops at the end of the queue when repeat is off", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });

            fireEvent.ended(audio);

            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(false);
            expect(spies.onHandleFetch).not.toHaveBeenCalled();
        });

        it("wraps to the start when repeat is all", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });
            fireEvent.click(mainButton("Repeat off"));
            fireEvent.click(mainButton("Repeat one"));

            fireEvent.ended(audio);

            expect(spies.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
            expect(spies.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 1 }));
        });

        it("replays a single-track queue when repeat is all", () => {
            const { audio, media, spies } = setup({ tracks: [makeTrack(1)] });
            fireEvent.click(mainButton("Repeat off"));
            fireEvent.click(mainButton("Repeat one"));

            fireEvent.ended(audio);

            expect(media.play).toHaveBeenCalledTimes(1);
            expect(spies.onHandleFetch).not.toHaveBeenCalled();
        });
    });

    describe("sleep timer", () => {
        const MINUTE = 60 * 1000;
        const START = new Date(2026, 0, 1, 22, 0, 0).getTime();

        beforeEach(() => {
            vi.useFakeTimers();
            vi.setSystemTime(START);
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        function setTimer(option: string) {
            fireEvent.click(mainButton("sleep timer"));
            fireEvent.click(screen.getByText(option));
        }

        // moves the clock to the given time after the timer was set, and lets the track report its progress
        function playUntil(audio: HTMLAudioElement, msAfterStart: number) {
            vi.setSystemTime(START + msAfterStart);
            fireEvent.timeUpdate(audio);
        }

        function moonIcon() {
            return mainButton("sleep timer").querySelector("img")?.getAttribute("src");
        }

        it("starts a timer and fills the moon", () => {
            setup({ tracks: [makeTrack(1)] });

            setTimer("30 minutes");

            expect(snackbarText()).toBe("Sleep timer: 30 minutes");
            expect(moonIcon()).toBe("/assets/audio_player_icons/moon-filled.svg");
        });

        it("keeps playing until the time is up, then pauses", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            setTimer("15 minutes");

            playUntil(audio, 14 * MINUTE);
            expect(media.pause).not.toHaveBeenCalled();

            playUntil(audio, 15 * MINUTE);
            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(snackbarText()).toBe("Sleep timer ended");
            expect(moonIcon()).toBe("/assets/audio_player_icons/moon.svg");
        });

        it("fades the volume over the last 20 seconds and puts it back after pausing", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            media.state.volume = 0.8;
            setTimer("15 minutes");

            playUntil(audio, 15 * MINUTE - 10000);
            expect(media.state.volume).toBeCloseTo(0.4);

            playUntil(audio, 15 * MINUTE - 5000);
            expect(media.state.volume).toBeCloseTo(0.2);

            playUntil(audio, 15 * MINUTE);
            expect(media.pause).toHaveBeenCalledTimes(1);
            expect(media.state.volume).toBe(0.8);
        });

        it("turning it off during the fade puts the volume back and stops the timer", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            media.state.volume = 0.8;
            setTimer("15 minutes");
            playUntil(audio, 15 * MINUTE - 10000);

            setTimer("Turn Off");

            expect(media.state.volume).toBe(0.8);
            expect(snackbarText()).toBe("Sleep timer off");

            playUntil(audio, 16 * MINUTE);
            expect(media.pause).not.toHaveBeenCalled();
        });

        it("keeps counting while paused, and is turned off if it ran out before playing again", () => {
            const { audio, media } = setup({ tracks: [makeTrack(1)] });
            setTimer("15 minutes");

            vi.setSystemTime(START + 20 * MINUTE);
            fireEvent.play(audio);
            fireEvent.timeUpdate(audio);

            expect(media.pause).not.toHaveBeenCalled();
            expect(moonIcon()).toBe("/assets/audio_player_icons/moon.svg");
        });
    });

    describe("when a stream fails", () => {
        beforeEach(() => {
            vi.useFakeTimers();
        });

        afterEach(() => {
            vi.useRealTimers();
        });

        function waitForSkip() {
            act(() => {
                vi.advanceTimersByTime(1500);
            });
        }

        // the track's own node fails, then the Audius stream endpoint fails too
        function failTrack(audio: HTMLAudioElement) {
            fireEvent.error(audio);
            fireEvent.error(audio);
        }

        it("switches to the Audius stream endpoint when the track's own node fails", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            fireEvent.error(audio);
            waitForSkip();

            expect(audio.src).toBe("https://api.audius.co/v1/tracks/1/stream");
            expect(spies.onHandleFetch).not.toHaveBeenCalled();
        });

        it("resumes from where it stopped when the node fails partway through", () => {
            const { audio, media } = setup({ tracks: makeTracks(3), initialIndex: 0 });
            media.state.currentTime = 42;

            fireEvent.error(audio);

            expect(audio.src).toBe("https://api.audius.co/v1/tracks/1/stream#t=42");
        });

        it("says which track failed, then skips to the next one, when the endpoint fails too", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            failTrack(audio);

            expect(snackbarText()).toBe("Couldn't play:\nTrack 1\nSkipping...");
            expect(spies.onHandleFetch).not.toHaveBeenCalled();

            waitForSkip();

            expect(spies.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
            expect(spies.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 2 }));
        });

        it("stops once every track in the queue has failed in a row", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            failTrack(audio);
            waitForSkip();
            failTrack(audio);
            waitForSkip();
            failTrack(audio);
            waitForSkip();

            expect(snackbarText()).toBe("Couldn't play any track in the queue.");
            expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([2, 3]);
            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(false);
        });

        it("stops at the end of the queue when the last track fails and repeat is off", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });

            failTrack(audio);
            waitForSkip();

            expect(snackbarText()).toBe("Couldn't play:\nTrack 3");
            expect(spies.onHandleFetch).not.toHaveBeenCalled();
            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(false);
        });

        it("wraps to the start when the last track fails and repeat is all", () => {
            localStorage.setItem("repeat_mode", JSON.stringify("all"));
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });

            failTrack(audio);
            waitForSkip();

            expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([1]);
        });

        it("counts again from zero once a track starts playing", () => {
            // with repeat off it would stop at the last track instead
            localStorage.setItem("repeat_mode", JSON.stringify("all"));
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            failTrack(audio);
            waitForSkip();
            fireEvent.playing(audio);
            failTrack(audio);
            waitForSkip();
            failTrack(audio);
            waitForSkip();

            expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([2, 3, 1]);
        });

        it("cancels the pending skip when another track is picked while it waits", () => {
            const { audio, spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            failTrack(audio);
            fireEvent.click(mainButton("Next"));
            waitForSkip();

            expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([2]);
        });

        it("only reports the error when there is nothing to skip to", () => {
            const { audio, spies } = setup({ tracks: [makeTrack(1)] });

            failTrack(audio);
            waitForSkip();

            expect(snackbarText()).toBe("Couldn't play:\nTrack 1");
            expect(spies.onHandleFetch).not.toHaveBeenCalled();
            expect(spies.onIsPlaying).toHaveBeenLastCalledWith(false);
        });
    });

    describe("shuffle", () => {
        // tracks 1..4, currently playing track 2 (index 1)
        function setupShuffle() {
            const tracks = makeTracks(4);
            // One random sort key per non-playing track [1, 3, 4] → order [4, 3, 1].
            vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
            const utils = setup({ tracks, initialIndex: 1 });
            fireEvent.click(mainButton("Shuffle Off"));
            return { ...utils, tracks };
        }

        it("enabling puts the playing track first and resets the index", () => {
            const { spies } = setupShuffle();

            expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(0);
            expect(snackbarText()).toBe("Shuffle Enabled!");
            // Only the main player has this control.
            expect(screen.getAllByRole("button", { name: "Shuffle On" })).toHaveLength(1);
        });

        it("advances through the shuffled order when tracks end", () => {
            const { audio, spies } = setupShuffle();

            fireEvent.ended(audio);
            expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 4 }));

            fireEvent.ended(audio);
            expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 3 }));

            fireEvent.ended(audio);
            expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 1 }));
        });

        it("disabling restores the index of the playing track in the original order", () => {
            const { audio, spies } = setupShuffle();
            fireEvent.ended(audio); // now playing track 4 (shuffled index 1)

            fireEvent.click(mainButton("Shuffle On"));

            expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(3);
            expect(snackbarText()).toBe("Shuffle Disabled!");
        });
    });

    describe("skip next / previous", () => {
        function playFor(audio: HTMLAudioElement, media: ReturnType<typeof fakeMedia>, seconds: number) {
            media.state.currentTime = seconds;
            fireEvent.timeUpdate(audio);
        }

        describe("next", () => {
            it("plays the next track in the queue", () => {
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                fireEvent.click(mainButton("Next"));

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(1);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("wraps from the last track to the first when repeat is on", () => {
                localStorage.setItem("repeat_mode", JSON.stringify("all"));
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });

                fireEvent.click(mainButton("Next"));

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(0);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 1 }));
            });

            it("stops at the last track when repeat is off", () => {
                const { spies } = setup({ tracks: makeTracks(2), initialIndex: 1 });

                fireEvent.click(mainButton("Next"));

                expect(spies.onSetCurrentTrackIndex).not.toHaveBeenCalled();
                expect(spies.onHandleFetch).not.toHaveBeenCalled();
                expect(snackbarText()).toBe("End of the queue reached!");
            });

            it("advances through repeated presses", () => {
                localStorage.setItem("repeat_mode", JSON.stringify("all"));
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                fireEvent.click(mainButton("Next"));
                fireEvent.click(mainButton("Next"));
                fireEvent.click(mainButton("Next"));

                expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([2, 3, 1]);
            });

            it.each([
                ["empty", []],
                ["single-track", [makeTrack(1)]],
            ])("does nothing with an %s queue", (_, tracks) => {
                const { spies } = setup({ tracks });

                fireEvent.click(mainButton("Next"));

                expect(spies.onSetCurrentTrackIndex).not.toHaveBeenCalled();
                expect(spies.onHandleFetch).not.toHaveBeenCalled();
            });

            it("follows the shuffled order when shuffle is on", () => {
                // Sort keys for the non-playing tracks [1, 3, 4] → shuffled order [2, 4, 3, 1].
                vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
                const { spies } = setup({ tracks: makeTracks(4), initialIndex: 1 });
                fireEvent.click(mainButton("Shuffle Off"));

                fireEvent.click(mainButton("Next"));

                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 4 }));
            });
        });

        describe("previous", () => {
            it("plays the previous track when within the first 3 seconds", () => {
                const { audio, media, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });
                playFor(audio, media, 2);

                fireEvent.click(mainButton("Previous"));

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(1);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("still goes back at exactly 3 seconds", () => {
                const { audio, media, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });
                playFor(audio, media, 3);

                fireEvent.click(mainButton("Previous"));

                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("restarts the current track after 3 seconds instead of going back", () => {
                const { audio, media, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });
                playFor(audio, media, 45);

                fireEvent.click(mainButton("Previous"));

                expect(media.state.currentTime).toBe(0);
                expect(screen.getAllByText("0:00").length).toBeGreaterThan(0);
                expect(spies.onHandleFetch).not.toHaveBeenCalled();
                expect(spies.onSetCurrentTrackIndex).not.toHaveBeenCalled();
            });

            it("goes back on a second press after restarting", () => {
                const { audio, media, spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });
                playFor(audio, media, 45);

                fireEvent.click(mainButton("Previous"));
                fireEvent.click(mainButton("Previous"));

                expect(spies.onHandleFetch).toHaveBeenCalledTimes(1);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("stops at the first track when repeat is off", () => {
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                fireEvent.click(mainButton("Previous"));

                expect(spies.onSetCurrentTrackIndex).not.toHaveBeenCalled();
                expect(spies.onHandleFetch).not.toHaveBeenCalled();
                expect(snackbarText()).toBe("Start of the queue reached!");
            });

            it("wraps from the first track to the last when repeat is on", () => {
                localStorage.setItem("repeat_mode", JSON.stringify("all"));
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                fireEvent.click(mainButton("Previous"));

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(2);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 3 }));
            });

            it.each([
                ["empty", []],
                ["single-track", [makeTrack(1)]],
            ])("restarts the track after 3 seconds with an %s queue", (_, tracks) => {
                const { audio, media, spies } = setup({ tracks });
                playFor(audio, media, 45);

                fireEvent.click(mainButton("Previous"));

                expect(media.state.currentTime).toBe(0);
                expect(snackbarText()).toBe("");
                expect(spies.onSetCurrentTrackIndex).not.toHaveBeenCalled();
                expect(spies.onHandleFetch).not.toHaveBeenCalled();
            });

            it("follows the shuffled order when shuffle is on", () => {
                // Shuffled order [2, 4, 3, 1]; from the start, previous wraps to the end when repeat is on.
                localStorage.setItem("repeat_mode", JSON.stringify("all"));
                vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
                const { spies } = setup({ tracks: makeTracks(4), initialIndex: 1 });
                fireEvent.click(mainButton("Shuffle Off"));

                fireEvent.click(mainButton("Previous"));

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(3);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 1 }));
            });
        });
    });

    describe("equalizer", () => {
        it("shows the visualizer by default, with no equalizer mounted", () => {
            setup({ tracks: makeTracks(3) });

            expect(screen.queryByTestId("visualizer")).not.toBeNull();
            expect(screen.queryByTestId("equalizer")).toBeNull();
        });

        it("the equalizer button swaps the visualizer for the equalizer and back", () => {
            setup({ tracks: makeTracks(3) });

            fireEvent.click(screen.getByLabelText("show equalizer"));
            expect(screen.queryByTestId("equalizer")).not.toBeNull();
            expect(screen.queryByTestId("visualizer")).toBeNull();

            fireEvent.click(screen.getByLabelText("show visualizer"));
            expect(screen.queryByTestId("visualizer")).not.toBeNull();
            expect(screen.queryByTestId("equalizer")).toBeNull();
        });
    });

    describe("shortcut help", () => {
        function overlay() {
            return document.querySelector(".ShortcutOverlay") as HTMLElement;
        }

        it("is hidden by default", () => {
            setup({ tracks: makeTracks(3) });

            expect(overlay().classList.contains("hidden")).toBe(true);
        });

        it("the keyboard shortcuts button toggles it open and closed", () => {
            setup({ tracks: makeTracks(3) });

            fireEvent.click(screen.getByLabelText("keyboard shortcuts"));
            expect(overlay().classList.contains("hidden")).toBe(false);

            fireEvent.click(screen.getByLabelText("keyboard shortcuts"));
            expect(overlay().classList.contains("hidden")).toBe(true);
        });

        it("? and / toggle it open and closed", () => {
            setup({ tracks: makeTracks(3) });

            fireEvent.keyDown(document.body, { key: "?" });
            expect(overlay().classList.contains("hidden")).toBe(false);

            fireEvent.keyDown(document.body, { key: "/" });
            expect(overlay().classList.contains("hidden")).toBe(true);
        });
    });

    describe("up next", () => {
        function upNextPane() {
            return document.querySelector(".UpNextList") as HTMLElement;
        }

        function upNextTitles() {
            return Array.from(document.querySelectorAll(".UpNextTitle")).map((title) => title.textContent);
        }

        it("is hidden by default", () => {
            setup({ tracks: makeTracks(3) });

            expect(upNextPane().className).toBe("GlassCard NoBg UpNextList hidden");
        });

        it("the up next button toggles it open and closed", () => {
            setup({ tracks: makeTracks(3) });

            fireEvent.click(screen.getByLabelText("queue"));
            expect(upNextPane().className).toBe("GlassCard NoBg UpNextList");

            fireEvent.click(screen.getByLabelText("queue"));
            expect(upNextPane().className).toBe("GlassCard NoBg UpNextList hidden");
        });

        it("lists only the tracks after the one playing", () => {
            setup({ tracks: makeTracks(4), initialIndex: 1 });

            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);
        });

        it("updates when skipping to the next track", () => {
            setup({ tracks: makeTracks(4), initialIndex: 0 });

            fireEvent.click(mainButton("Next"));

            expect(upNextTitles()).toEqual(["Track 3", "Track 4"]);
        });

        it("updates when a track ends", () => {
            const { audio } = setup({ tracks: makeTracks(3), initialIndex: 0 });

            fireEvent.ended(audio);

            expect(upNextTitles()).toEqual(["Track 3"]);
        });

        it("is empty when the last track in the queue is playing", () => {
            setup({ tracks: makeTracks(3), initialIndex: 2 });

            expect(upNextTitles()).toEqual([]);
            expect(screen.getByText("Nothing in the queue.")).toBeTruthy();
        });

        it("shows the shuffled order when shuffle is on", () => {
            // Sort keys for the non-playing tracks [2, 3, 4] → shuffled order [1, 4, 3, 2].
            vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
            setup({ tracks: makeTracks(4), initialIndex: 0 });

            fireEvent.click(mainButton("Shuffle Off"));

            expect(upNextTitles()).toEqual(["Track 4", "Track 3", "Track 2"]);
        });

        it("goes back to the original order when shuffle is turned off", () => {
            vi.spyOn(Math, "random").mockReturnValueOnce(0.9).mockReturnValueOnce(0.5).mockReturnValueOnce(0.1);
            setup({ tracks: makeTracks(4), initialIndex: 0 });

            fireEvent.click(mainButton("Shuffle Off"));
            fireEvent.click(mainButton("Shuffle On"));

            expect(upNextTitles()).toEqual(["Track 2", "Track 3", "Track 4"]);
        });
    });

    describe("keyboard shortcuts", () => {
        function press(key: string, options: { target?: Element; repeat?: boolean; ctrlKey?: boolean } = {}) {
            const { target = document.body, ...rest } = options;
            return fireEvent.keyDown(target, { key, ...rest });
        }

        it("space plays and pauses, without scrolling the page", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            let notPrevented = false;
            await act(async () => {
                notPrevented = press(" ");
            });
            expect(media.play).toHaveBeenCalledTimes(1);
            expect(notPrevented).toBe(false);

            await act(async () => {
                press(" ");
            });
            expect(media.pause).toHaveBeenCalledTimes(1);
        });

        it("holding space does not toggle repeatedly", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            await act(async () => {
                press(" ", { repeat: true });
            });

            expect(media.play).not.toHaveBeenCalled();
        });

        it("M toggles mute, but not while held", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            press("m");
            expect(media.state.muted).toBe(true);

            press("M", { repeat: true });
            expect(media.state.muted).toBe(true);

            press("M");
            expect(media.state.muted).toBe(false);
        });

        it("the arrow keys seek by 10 seconds, and keep seeking while held", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.duration = 200;
            media.state.currentTime = 50;

            press("ArrowRight");
            expect(media.state.currentTime).toBe(60);

            press("ArrowRight", { repeat: true });
            expect(media.state.currentTime).toBe(70);

            press("ArrowLeft");
            expect(media.state.currentTime).toBe(60);
        });

        it("the arrow keys do not seek while a slider is focused", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.duration = 200;
            media.state.currentTime = 50;

            press("ArrowRight", { target: mainSlider("Volume") });

            expect(media.state.currentTime).toBe(50);
        });

        it("+, = and - change the volume in steps of 5", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.volume = 0.5;

            press("-");
            expect(media.state.volume).toBe(0.45);
            expect(snackbarText()).toBe("Volume: 45");

            press("=");
            press("+");
            expect(media.state.volume).toBe(0.55);
        });

        it("keeps the volume between 0 and 1", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            media.state.volume = 0.03;
            press("-");
            expect(media.state.volume).toBe(0);

            media.state.volume = 0.98;
            press("+");
            expect(media.state.volume).toBe(1);
        });

        it("raising the volume unmutes", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.muted = true;

            press("+");

            expect(media.state.muted).toBe(false);
        });

        it("the volume keys work while a slider is focused", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            media.state.volume = 0.5;

            press("-", { target: mainSlider("Volume") });

            expect(media.state.volume).toBe(0.45);
        });

        it("ignores keys typed into a text field", async () => {
            const { media } = setup({ tracks: [makeTrack(1)] });
            const input = document.body.appendChild(document.createElement("input"));

            await act(async () => {
                press(" ", { target: input });
            });
            press("m", { target: input });
            press("-", { target: input });

            expect(media.play).not.toHaveBeenCalled();
            expect(media.state.muted).toBe(false);
            expect(media.state.volume).toBe(1);
            input.remove();
        });

        it("leaves browser shortcuts such as Ctrl+M alone", () => {
            const { media } = setup({ tracks: [makeTrack(1)] });

            press("m", { ctrlKey: true });

            expect(media.state.muted).toBe(false);
        });

        it("removes the same keydown listener it added once the player unmounts", () => {
            const add = vi.spyOn(window, "addEventListener");
            const remove = vi.spyOn(window, "removeEventListener");
            const { unmount } = setup({ tracks: [makeTrack(1)] });
            const added = add.mock.calls.filter(([type]) => type === "keydown").map(([, listener]) => listener);

            unmount();
            const removed = remove.mock.calls.filter(([type]) => type === "keydown").map(([, listener]) => listener);

            expect(added).toHaveLength(1);
            expect(removed).toEqual(added);
        });
    });

    describe("media session", () => {
        // jsdom has no Media Session API, so install a small fake on navigator.
        let handlers: Map<MediaSessionAction, MediaSessionActionHandler | null>;
        let mediaSession: {
            metadata: FakeMediaMetadata | null;
            setActionHandler: ReturnType<typeof vi.fn>;
            setPositionState: ReturnType<typeof vi.fn>;
        };
        let metadataCount: number;

        class FakeMediaMetadata {
            title?: string;
            artist?: string;
            artwork?: MediaImage[];

            constructor(init: MediaMetadataInit) {
                metadataCount++;
                Object.assign(this, init);
            }
        }

        beforeEach(() => {
            handlers = new Map();
            metadataCount = 0;
            mediaSession = {
                metadata: null,
                setActionHandler: vi.fn((action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
                    handlers.set(action, handler);
                }),
                setPositionState: vi.fn(),
            };
            Object.defineProperty(navigator, "mediaSession", { configurable: true, value: mediaSession });
            vi.stubGlobal("MediaMetadata", FakeMediaMetadata);
        });

        afterEach(() => {
            // Unmount first: the player's cleanup still needs navigator.mediaSession.
            cleanup();
            Reflect.deleteProperty(navigator, "mediaSession");
            vi.unstubAllGlobals();
        });

        // What a media key / lock screen button press does.
        async function press(action: MediaSessionAction, details: Partial<MediaSessionActionDetails> = {}) {
            await act(async () => {
                handlers.get(action)?.({ action, ...details });
            });
        }

        const ACTIONS: MediaSessionAction[] = [
            "play", "pause", "nexttrack", "previoustrack", "seekbackward", "seekforward", "seekto",
        ];

        describe("action handlers", () => {
            it("registers a handler for every supported action on mount", () => {
                setup({ tracks: [makeTrack(1)] });

                for (const action of ACTIONS) {
                    expect(handlers.get(action)).toEqual(expect.any(Function));
                }
            });

            it("removes every handler on unmount", () => {
                const { unmount } = setup({ tracks: [makeTrack(1)] });

                unmount();

                for (const action of ACTIONS) {
                    expect(handlers.get(action)).toBeNull();
                }
            });

            it("registers the handlers only once, not on every render", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });
                const callsAfterMount = mediaSession.setActionHandler.mock.calls.length;

                media.state.currentTime = 5;
                fireEvent.timeUpdate(audio);
                media.state.currentTime = 6;
                fireEvent.timeUpdate(audio);

                expect(mediaSession.setActionHandler).toHaveBeenCalledTimes(callsAfterMount);
            });

            it("play starts playback when paused", async () => {
                const { media } = setup({ tracks: [makeTrack(1)] });

                await press("play");

                expect(media.play).toHaveBeenCalledTimes(1);
            });

            it("pause stops playback when playing", async () => {
                const { media } = setup({ tracks: [makeTrack(1)] });
                media.state.paused = false;

                await press("pause");

                expect(media.pause).toHaveBeenCalledTimes(1);
            });

            it("nexttrack plays the next track", async () => {
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                await press("nexttrack");

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(1);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("previoustrack plays the previous track", async () => {
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 2 });

                await press("previoustrack");

                expect(spies.onSetCurrentTrackIndex).toHaveBeenLastCalledWith(1);
                expect(spies.onHandleFetch).toHaveBeenLastCalledWith(expect.objectContaining({ track_id: 2 }));
            });

            it("uses the latest queue position, not the one from the first render", async () => {
                const { spies } = setup({ tracks: makeTracks(3), initialIndex: 0 });

                await press("nexttrack");
                await press("nexttrack");

                expect(spies.onHandleFetch.mock.calls.map(([track]) => track.track_id)).toEqual([2, 3]);
            });

            it("seekbackward and seekforward skip 10 seconds", async () => {
                const { media } = setup({ tracks: [makeTrack(1)] });
                media.state.currentTime = 30;

                await press("seekforward");
                expect(media.state.currentTime).toBe(40);

                await press("seekbackward");
                expect(media.state.currentTime).toBe(30);
            });

            it("seekto jumps to the requested time", async () => {
                const { media } = setup({ tracks: [makeTrack(1)] });

                await press("seekto", { seekTime: 72 });

                expect(media.state.currentTime).toBe(72);
                expect(screen.getAllByText("1:12").length).toBeGreaterThan(0);
            });

            it("seekto without a seekTime does nothing", async () => {
                const { media } = setup({ tracks: [makeTrack(1)] });
                media.state.currentTime = 30;

                await press("seekto");

                expect(media.state.currentTime).toBe(30);
            });
        });

        describe("metadata", () => {
            it("shows the current track's title, artist and artwork", () => {
                setup({ tracks: [makeTrack(1)] });

                expect(mediaSession.metadata).toMatchObject({
                    title: "Track 1",
                    artist: "artist1",
                    artwork: [{ src: "https://example.com/art/1.jpg", sizes: "480x480" }],
                });
            });

            it("is not set for a track without a stream url", () => {
                setup({ tracks: [makeTrack(1, { url: "" })] });

                expect(mediaSession.metadata).toBeNull();
            });

            it("updates when the track changes", async () => {
                setup({ tracks: makeTracks(2), initialIndex: 0 });

                await press("nexttrack");

                expect(mediaSession.metadata?.title).toBe("Track 2");
                expect(mediaSession.metadata?.artist).toBe("artist2");
            });

            it("is not rebuilt while the track plays", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });
                const builtOnMount = metadataCount;

                media.state.currentTime = 5;
                fireEvent.timeUpdate(audio);
                media.state.currentTime = 6;
                fireEvent.timeUpdate(audio);

                expect(metadataCount).toBe(builtOnMount);
            });
        });

        describe("position state", () => {
            it("is not reported before the duration is known", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });

                media.state.currentTime = 5;
                fireEvent.timeUpdate(audio);

                expect(mediaSession.setPositionState).not.toHaveBeenCalled();
            });

            it("reports the duration and the current position as the track plays", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });
                media.state.duration = 200;
                fireEvent.loadedData(audio);

                media.state.currentTime = 65;
                fireEvent.timeUpdate(audio);

                expect(mediaSession.setPositionState).toHaveBeenLastCalledWith({ duration: 200, position: 65 });
            });

            it("keeps the position within the duration", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });
                media.state.duration = 100;
                fireEvent.loadedData(audio);

                media.state.currentTime = 150;
                fireEvent.timeUpdate(audio);

                expect(mediaSession.setPositionState).toHaveBeenLastCalledWith({ duration: 100, position: 100 });
            });

            it("is not reported for a non-finite duration", () => {
                const { audio, media } = setup({ tracks: [makeTrack(1)] });
                media.state.duration = Infinity;
                fireEvent.loadedData(audio);

                expect(mediaSession.setPositionState).not.toHaveBeenCalled();
            });
        });
    });

    describe("scrolling", () => {
        afterEach(() => {
            Reflect.deleteProperty(document.documentElement, "scrollTop");
        });

        function scrollTo(y: number) {
            Object.defineProperty(document.documentElement, "scrollTop", { configurable: true, value: y });
            fireEvent.scroll(window);
        }

        it("renders both players, showing only the main one before scrolling", () => {
            const { container } = setup({ tracks: [makeTrack(1)] });

            expect(container.querySelector(".AudioPlayer")?.className).toBe("GlassCard AudioPlayer");
            expect(container.querySelector(".MiniAudioPlayer")?.className).toBe("GlassCard NoBg MiniAudioPlayer hidden");
        });

        it("switches to the mini player after scrolling past the threshold", () => {
            const { container } = setup({ tracks: [makeTrack(1)] });

            scrollTo(556);
            expect(container.querySelector(".AudioPlayer")?.className).toBe("GlassCard AudioPlayer hidden");
            expect(container.querySelector(".MiniAudioPlayer")?.className).toBe("GlassCard NoBg MiniAudioPlayer");

            scrollTo(555);
            expect(container.querySelector(".AudioPlayer")?.className).toBe("GlassCard AudioPlayer");
            expect(container.querySelector(".MiniAudioPlayer")?.className).toBe("GlassCard NoBg MiniAudioPlayer hidden");
        });

        it("removes the scroll listener on unmount", () => {
            const removeSpy = vi.spyOn(window, "removeEventListener");
            const { unmount } = setup({ tracks: [makeTrack(1)] });

            unmount();

            expect(removeSpy).toHaveBeenCalledWith("scroll", expect.any(Function));
        });
    });
});
