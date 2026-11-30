// @vitest-environment jsdom
import { render, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import AudioPlayerUI from "../../../../ui/dashboard_components/audioplayer_components/AudioPlayerUI";
import { makeLibrary, withLibrary } from "../../../library";
import { makeAudioPlayerControls, makeAudioPlayerUIProps } from "../../../audioPlayerUIProps";

describe("AudioPlayerUI", () => {
    afterEach(() => {
        cleanup();
    });

    it("renders both the main and mini players", () => {
        const { container } = render(<AudioPlayerUI {...makeAudioPlayerUIProps()} />, { wrapper: withLibrary(makeLibrary(), makeAudioPlayerControls()) });

        expect(container.querySelector(".AudioPlayer")).not.toBeNull();
        expect(container.querySelector(".MiniAudioPlayer")).not.toBeNull();
    });

    it("shows exactly one of them depending on scroll position", () => {
        const { container, rerender } = render(<AudioPlayerUI {...makeAudioPlayerUIProps({ isScrolled: false })} />, {
            wrapper: withLibrary(makeLibrary(), makeAudioPlayerControls()),
        });

        expect(container.querySelector(".AudioPlayer")?.className).toBe("GlassCard AudioPlayer");
        expect(container.querySelector(".MiniAudioPlayer")?.className).toBe("GlassCard NoBg MiniAudioPlayer hidden");

        rerender(<AudioPlayerUI {...makeAudioPlayerUIProps({ isScrolled: true })} />);

        expect(container.querySelector(".AudioPlayer")?.className).toBe("GlassCard AudioPlayer hidden");
        expect(container.querySelector(".MiniAudioPlayer")?.className).toBe("GlassCard NoBg MiniAudioPlayer");
    });
});
