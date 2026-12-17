// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import SleepTimerMenu from "../../../../ui/dashboard_components/audioplayer_components/SleepTimerMenu";
import type { SleepTimerMenuProps } from "../../../../utils/types/prop_types";
import { makeAudioPlayerControls } from "../../../audioPlayerUIProps";
import { makeLibrary, withLibrary } from "../../../library";

function setup(props: Partial<SleepTimerMenuProps> = {}) {
    const onSetSleepTimer = vi.fn();
    const controls = makeAudioPlayerControls({ onSetSleepTimer });
    render(
        <SleepTimerMenu isSleepTimerEnabled={false} sleepEndsAt={0} {...props} />,
        { wrapper: withLibrary(makeLibrary(), controls) },
    );
    return { onSetSleepTimer };
}

function moonButton() {
    return screen.getByLabelText("sleep timer");
}

function menu() {
    return moonButton().parentElement!.querySelector(".PopupMenu") as HTMLElement;
}

describe("SleepTimerMenu", () => {
    afterEach(() => {
        cleanup();
    });

    it("shows an outlined moon while the timer is off", () => {
        setup();

        expect(moonButton().querySelector("img")?.getAttribute("src")).toBe("/assets/audio_player_icons/moon.svg");
        expect(menu().classList.contains("hidden")).toBe(true);
    });

    it("opens from the moon with a choice of minutes, and no Turn Off while the timer is off", () => {
        setup();

        fireEvent.click(moonButton());

        expect(menu().classList.contains("hidden")).toBe(false);
        const options = Array.from(menu().querySelectorAll(".PopupMenuItem")).map((item) => item.textContent?.trim());
        expect(options).toEqual(["15 minutes", "30 minutes", "45 minutes", "60 minutes"]);
    });

    it("starts the chosen timer and closes", () => {
        const { onSetSleepTimer } = setup();
        fireEvent.click(moonButton());

        fireEvent.click(screen.getByText("30 minutes"));

        expect(onSetSleepTimer).toHaveBeenCalledWith(30);
        expect(menu().classList.contains("hidden")).toBe(true);
    });

    it("shows a filled moon, the minutes left and a Turn Off option while the timer runs", () => {
        const { onSetSleepTimer } = setup({ isSleepTimerEnabled: true, sleepEndsAt: Date.now() + 11.5 * 60 * 1000 });

        expect(moonButton().querySelector("img")?.getAttribute("src")).toBe("/assets/audio_player_icons/moon-filled.svg");

        fireEvent.click(moonButton());
        expect(menu().textContent).toContain("Stops in 12 min");

        fireEvent.click(screen.getByText("Turn Off"));
        expect(onSetSleepTimer).toHaveBeenCalledWith(null);
    });

    it("closes when clicking outside it, and when the moon is clicked again", () => {
        setup();

        fireEvent.click(moonButton());
        fireEvent.mouseDown(document.body);
        expect(menu().classList.contains("hidden")).toBe(true);

        fireEvent.click(moonButton());
        fireEvent.mouseDown(moonButton());
        fireEvent.click(moonButton());
        expect(menu().classList.contains("hidden")).toBe(true);
    });
});
