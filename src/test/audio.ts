import { vi } from "vitest";
import type { RefObject } from "react";

export interface FakeAudioState {
    paused: boolean;
    currentTime: number;
    duration: number;
    volume: number;
    muted: boolean;
}

// an <audio> element whose playback state the test controls, since jsdom doesn't play media
export function makeFakeAudio(initial: Partial<FakeAudioState> = {}) {
    const audio = document.createElement("audio");
    const state: FakeAudioState = { paused: true, currentTime: 0, duration: 0, volume: 1, muted: false, ...initial };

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

    const ref: RefObject<HTMLAudioElement | null> = { current: audio };

    return { audio, state, play, pause, ref };
}
