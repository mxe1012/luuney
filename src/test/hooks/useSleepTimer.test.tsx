// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import useSleepTimer from "../../hooks/useSleepTimer";
import SnackbarProvider from "../../hooks/SnackbarContext";
import { makeFakeAudio } from "../audio";

const START = new Date("2026-12-21T22:00:00Z").getTime();
const MINUTE = 60 * 1000;

function setup() {
    const media = makeFakeAudio({ paused: false, volume: 0.8 });
    const onIsPlaying = vi.fn();
    const hook = renderHook(() => useSleepTimer({ audioRef: media.ref, onIsPlaying }), { wrapper: SnackbarProvider });
    return { ...hook, ...media, onIsPlaying };
}

function startTimer(result: { current: ReturnType<typeof useSleepTimer> }, minutes: number | null) {
    act(() => result.current.handleSetSleepTimer(minutes));
}

function check(result: { current: ReturnType<typeof useSleepTimer> }, audio: HTMLAudioElement) {
    act(() => result.current.checkSleepTimer(audio));
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("useSleepTimer", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(START);
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it("starts turned off", () => {
        const { result } = setup();

        expect(result.current.isSleepTimerEnabled).toBe(false);
    });

    describe("setting the timer", () => {
        it("ends the given number of minutes from now", () => {
            const { result } = setup();

            startTimer(result, 15);

            expect(result.current.isSleepTimerEnabled).toBe(true);
            expect(result.current.sleepEndsAt).toBe(START + 15 * MINUTE);
            expect(snackbarText()).toBe("Sleep timer: 15 minutes");
        });

        it("turns off with null", () => {
            const { result } = setup();
            startTimer(result, 15);

            startTimer(result, null);

            expect(result.current.isSleepTimerEnabled).toBe(false);
            expect(snackbarText()).toBe("Sleep timer off");
        });
    });

    describe("checking the timer as the track plays", () => {
        it("does nothing while the timer is off", () => {
            const { result, audio, state, pause } = setup();

            check(result, audio);

            expect(state.volume).toBe(0.8);
            expect(pause).not.toHaveBeenCalled();
        });

        it("leaves the volume alone before the last 20 seconds", () => {
            const { result, audio, state } = setup();
            startTimer(result, 15);

            vi.setSystemTime(START + 15 * MINUTE - 30000);
            check(result, audio);

            expect(state.volume).toBe(0.8);
        });

        it("fades the volume over the last 20 seconds", () => {
            const { result, audio, state } = setup();
            startTimer(result, 15);

            vi.setSystemTime(START + 15 * MINUTE - 10000);
            check(result, audio);
            expect(state.volume).toBeCloseTo(0.4);

            vi.setSystemTime(START + 15 * MINUTE - 5000);
            check(result, audio);
            expect(state.volume).toBeCloseTo(0.2);
        });

        it("pauses, puts the volume back and turns off once it runs out", () => {
            const { result, audio, state, pause } = setup();
            startTimer(result, 15);
            vi.setSystemTime(START + 15 * MINUTE - 10000);
            check(result, audio);

            vi.setSystemTime(START + 15 * MINUTE);
            check(result, audio);

            expect(pause).toHaveBeenCalled();
            expect(state.volume).toBe(0.8);
            expect(result.current.isSleepTimerEnabled).toBe(false);
            expect(snackbarText()).toBe("Sleep timer ended");
        });

        it("puts the faded volume back when the timer is turned off", () => {
            const { result, audio, state } = setup();
            startTimer(result, 15);
            vi.setSystemTime(START + 15 * MINUTE - 10000);
            check(result, audio);

            startTimer(result, null);

            expect(state.volume).toBe(0.8);
        });

        it("puts the faded volume back when a new timer is set", () => {
            const { result, audio, state } = setup();
            startTimer(result, 15);
            vi.setSystemTime(START + 15 * MINUTE - 10000);
            check(result, audio);

            startTimer(result, 30);

            expect(state.volume).toBe(0.8);
        });
    });

    describe("playing", () => {
        it("marks the player as playing", () => {
            const { result, onIsPlaying } = setup();

            act(() => result.current.handlePlay());

            expect(onIsPlaying).toHaveBeenCalledWith(true);
        });

        it("keeps a timer that hasn't run out", () => {
            const { result } = setup();
            startTimer(result, 15);

            vi.setSystemTime(START + 5 * MINUTE);
            act(() => result.current.handlePlay());

            expect(result.current.isSleepTimerEnabled).toBe(true);
        });

        it("turns off a timer that ran out while paused and puts the volume back", () => {
            const { result, audio, state } = setup();
            startTimer(result, 15);
            vi.setSystemTime(START + 15 * MINUTE - 10000);
            check(result, audio);

            vi.setSystemTime(START + 20 * MINUTE);
            act(() => result.current.handlePlay());

            expect(result.current.isSleepTimerEnabled).toBe(false);
            expect(state.volume).toBe(0.8);
        });
    });
});
