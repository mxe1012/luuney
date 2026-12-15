import { vi } from "vitest";
import type { AudioPlayerStateProps } from "../utils/types";
import type { AudioPlayerControlsContextType } from "../utils/context_types";
import { makeTrack } from "./fixtures";

// Default props for MainAudioPlayer / MiniAudioPlayer tests.
export function makeAudioPlayerUIProps(overrides: Partial<AudioPlayerStateProps> = {}): AudioPlayerStateProps {
    return {
        track: makeTrack(1),
        duration: 200,
        currentTime: 65,
        isPlaying: false,
        isFavorited: false,
        isShuffle: false,
        isScrolled: false,
        isMuted: false,
        isSleepTimerEnabled: false,
        sleepEndsAt: 0,
        volume: 0.8,
        repeatMode: "off",
        REPEAT_MODES: ["off", "one", "all"] as const,
        progressTrack: 32.5,
        progressVolume: 80,
        onHandleUpNextVisibility: vi.fn(),
        onHandleShortcutOverlayVisibility: vi.fn(),
        ...overrides,
    };
}

// Default control handlers for components that read from AudioPlayerControlsContext.
export function makeAudioPlayerControls(overrides: Partial<AudioPlayerControlsContextType> = {}): AudioPlayerControlsContextType {
    return {
        onHandleSeek: vi.fn(),
        onHandleShuffle: vi.fn(),
        onHandleRewind: vi.fn(),
        onHandleSkipNext: vi.fn(),
        onHandleSkipPrev: vi.fn(),
        onHandleTogglePlay: vi.fn().mockResolvedValue(undefined),
        onHandleFastForward: vi.fn(),
        onHandleToggleMute: vi.fn(),
        onHandleVolumeChange: vi.fn(),
        onCycleRepeatMode: vi.fn(),
        onSetSleepTimer: vi.fn(),
        ...overrides,
    };
}

// Splits a test's overrides into the player's control handlers and the rest,
// so a setup() can keep taking both in one object.
export function splitControls<P>(overrides: Partial<P & AudioPlayerControlsContextType>) {
    const keys = Object.keys(makeAudioPlayerControls());
    const controls: Partial<AudioPlayerControlsContextType> = {};
    const rest: Partial<P> = {};

    for (const [key, value] of Object.entries(overrides)) {
        if (keys.includes(key)) Object.assign(controls, { [key]: value });
        else Object.assign(rest, { [key]: value });
    }

    return { controls: makeAudioPlayerControls(controls), rest };
}
