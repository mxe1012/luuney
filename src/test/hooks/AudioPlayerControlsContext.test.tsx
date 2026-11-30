// @vitest-environment jsdom
import { renderHook, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { useAudioPlayerControls } from "../../hooks/AudioPlayerControlsContext";
import { makeAudioPlayerControls } from "../audioPlayerUIProps";
import { makeLibrary, withLibrary } from "../library";

describe("useAudioPlayerControls", () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("returns the controls provided around it", () => {
        const controls = makeAudioPlayerControls();

        const { result } = renderHook(() => useAudioPlayerControls(), { wrapper: withLibrary(makeLibrary(), controls) });

        expect(result.current).toBe(controls);
    });

    it("throws when used outside an AudioPlayerControlsContext provider", () => {
        // React logs the error it catches, which would only clutter the test output.
        vi.spyOn(console, "error").mockImplementation(() => {});

        expect(() => renderHook(() => useAudioPlayerControls())).toThrow("useAudioPlayerControls must be used within an AudioPlayerControlsContext provider");
    });
});
