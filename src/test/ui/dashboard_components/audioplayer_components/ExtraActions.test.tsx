// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import ExtraActions from "../../../../ui/dashboard_components/audioplayer_components/ExtraActions";
import type { ExtraActionsProps } from "../../../../utils/types/prop_types";
import { makeAudioPlayerControls } from "../../../audioPlayerUIProps";
import { makeLibrary, withLibrary } from "../../../library";

function setup(overrides: Partial<ExtraActionsProps> = {}) {
    const props: ExtraActionsProps = {
        isSleepTimerEnabled: false,
        sleepEndsAt: 0,
        isEqualizerVisible: false,
        onHandleShortcutOverlayVisibility: vi.fn(),
        onHandleEqualizerVisibility: vi.fn(),
        ...overrides,
    };
    render(<ExtraActions {...props} />, { wrapper: withLibrary(makeLibrary(), makeAudioPlayerControls()) });
    return { props };
}

describe("ExtraActions", () => {
    afterEach(() => {
        cleanup();
    });

    it("is its own card with the sleep timer, shortcuts and equalizer buttons", () => {
        setup();

        expect(document.querySelector(".GlassCard.ExtraActions")).not.toBeNull();
        expect(screen.getByLabelText("sleep timer")).toBeTruthy();
        expect(screen.getByLabelText("keyboard shortcuts")).toBeTruthy();
        expect(screen.getByLabelText("show equalizer")).toBeTruthy();
    });

    it("shows the moon filled while the sleep timer runs", () => {
        setup({ isSleepTimerEnabled: true, sleepEndsAt: Date.now() + 60 * 1000 });

        expect(screen.getByLabelText("sleep timer").querySelector("img")?.getAttribute("src")).toBe("/assets/audio_player_icons/moon-filled.svg");
    });

    it("the keyboard button toggles the shortcut help", () => {
        const { props } = setup();

        fireEvent.click(screen.getByLabelText("keyboard shortcuts"));

        expect(props.onHandleShortcutOverlayVisibility).toHaveBeenCalledTimes(1);
    });

    it("the equalizer button swaps views, and offers the visualizer back while the equalizer is shown", () => {
        const { props } = setup({ isEqualizerVisible: true });

        fireEvent.click(screen.getByLabelText("show visualizer"));

        expect(props.onHandleEqualizerVisibility).toHaveBeenCalledTimes(1);
    });
});
