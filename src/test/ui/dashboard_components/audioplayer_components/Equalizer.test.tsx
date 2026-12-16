// @vitest-environment jsdom
import { createRef } from "react";
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import Equalizer from "../../../../ui/dashboard_components/audioplayer_components/Equalizer";

// --- Web Audio fake -------------------------------------------------------

const audioContexts: FakeAudioContext[] = [];

class FakeFilter {
    type = "";
    frequency = { value: 0 };
    Q = { value: 0 };
    gain = { value: 0, setTargetAtTime: vi.fn((value: number) => { this.gain.value = value; }) };
    connect = vi.fn();
}

class FakeAudioContext {
    currentTime = 0;
    destination = {};
    filters: FakeFilter[] = [];
    analyser = { fftSize: 0, smoothingTimeConstant: 0, connect: vi.fn() };
    createMediaElementSource = vi.fn(() => ({ connect: vi.fn() }));
    createAnalyser = vi.fn(() => this.analyser);
    createBiquadFilter = vi.fn(() => {
        const filter = new FakeFilter();
        this.filters.push(filter);
        return filter;
    });
    resume = vi.fn().mockResolvedValue(undefined);

    constructor() {
        audioContexts.push(this);
    }
}

describe("Equalizer", () => {
    beforeEach(() => {
        audioContexts.length = 0;
        localStorage.clear();
        vi.stubGlobal("AudioContext", FakeAudioContext);
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
    });

    // A fresh element per test: the audio graph is cached per element.
    function setup(isPlaying = false) {
        const audioRef = createRef<HTMLAudioElement>() as { current: HTMLAudioElement | null };
        audioRef.current = document.createElement("audio");
        const utils = render(<Equalizer audioRef={audioRef} isPlaying={isPlaying} />);
        return { ...utils, audioRef };
    }

    function bands() {
        return screen.getAllByRole("slider") as HTMLInputElement[];
    }

    it("shows ten bands from 32Hz to 16kHz, all flat", () => {
        setup();

        expect(bands().map((band) => band.getAttribute("aria-label"))).toEqual(
            ["32Hz", "64Hz", "125Hz", "250Hz", "500Hz", "1kHz", "2kHz", "4kHz", "8kHz", "16kHz"]
        );
        expect(bands().every((band) => band.value === "0" && band.min === "-12" && band.max === "12")).toBe(true);
    });

    it("styles every band like the seek bar, filled up to its gain", () => {
        setup();
        fireEvent.change(bands()[0], { target: { value: "12" } });

        expect(bands().every((band) => band.classList.contains("progress-slider"))).toBe(true);
        expect(bands()[0].style.getPropertyValue("--progress")).toBe("100%");
        expect(bands()[1].style.getPropertyValue("--progress")).toBe("50%");
    });

    it("doesn't connect to Web Audio before anything plays", () => {
        setup(false);

        expect(audioContexts).toHaveLength(0);
    });

    it("sets each band's filter to its gain once playing", () => {
        setup(true);
        const [context] = audioContexts;

        fireEvent.change(bands()[2], { target: { value: "6" } });

        expect(context.filters.map((filter) => filter.frequency.value)).toEqual(
            [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]
        );
        expect(context.filters[2].gain.setTargetAtTime).toHaveBeenLastCalledWith(6, 0, 0.02);
        expect(context.filters[3].gain.value).toBe(0);
        expect(context.resume).toHaveBeenCalled();
    });

    it("saves the gains and starts from them next time", () => {
        const { unmount } = setup();
        fireEvent.change(bands()[9], { target: { value: "-4" } });
        unmount();

        expect(JSON.parse(localStorage.getItem("equalizer_gains")!)[9]).toBe(-4);

        setup();
        expect(bands()[9].value).toBe("-4");
    });

    it("builds the audio graph with the saved gains, so they apply before the equalizer is opened", () => {
        localStorage.setItem("equalizer_gains", JSON.stringify([5, 0, 0, 0, 0, 0, 0, 0, 0, -5]));
        setup(true);
        const [context] = audioContexts;

        expect(context.filters[0].gain.value).toBe(5);
        expect(context.filters[9].gain.value).toBe(-5);
    });
});
