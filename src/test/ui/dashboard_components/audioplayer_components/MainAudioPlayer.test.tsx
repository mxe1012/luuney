// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import MainAudioPlayer from "../../../../ui/dashboard_components/audioplayer_components/MainAudioPlayer";
import type { AudioPlayerStateProps } from "../../../../utils/types";
import type { AudioPlayerControlsContextType, LibraryContextType } from "../../../../utils/context_types";
import { makeAudioPlayerUIProps, splitControls } from "../../../audioPlayerUIProps";
import { makePlaylist, makeTrack } from "../../../fixtures";
import { makeLibrary, withLibrary } from "../../../library";

type LibraryValues = Pick<LibraryContextType, "playlists" | "onHandleAddToPlaylist" | "onHandleCreatePlaylist" | "onAddToFavorites">;

// the playlist menu and the favorite button read their values from LibraryContext
// the controls come from AudioPlayerControlsContext
function setup(overrides: Partial<AudioPlayerStateProps & LibraryValues & AudioPlayerControlsContextType> = {}) {
    const { controls, rest } = splitControls<AudioPlayerStateProps & LibraryValues>(overrides);
    const { playlists, onHandleAddToPlaylist, onHandleCreatePlaylist, onAddToFavorites, ...own } = rest;
    const library = makeLibrary({
        ...(playlists && { playlists }),
        ...(onHandleAddToPlaylist && { onHandleAddToPlaylist }),
        ...(onHandleCreatePlaylist && { onHandleCreatePlaylist }),
        ...(onAddToFavorites && { onAddToFavorites }),
    });
    const props = makeAudioPlayerUIProps(own);
    const utils = render(<MainAudioPlayer {...props} />, { wrapper: withLibrary(library, controls) });
    return { ...utils, props: { ...props, ...controls, playlists: library.playlists, onHandleAddToPlaylist: library.onHandleAddToPlaylist, onHandleCreatePlaylist: library.onHandleCreatePlaylist, onAddToFavorites: library.onAddToFavorites } };
}

function playerRoot(container: HTMLElement) {
    return container.querySelector(".AudioPlayer") as HTMLElement;
}

function playlistMenu(container: HTMLElement) {
    return container.querySelector(".PopupMenu") as HTMLElement;
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("MainAudioPlayer", () => {
    afterEach(() => {
        cleanup();
    });

    it("shows the track title, artist, artwork and times", () => {
        const { container } = setup({ currentTime: 65, duration: 200 });

        expect(screen.getByRole("heading", { level: 2 }).textContent?.trim()).toBe("Track 1");
        expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("artist1");
        expect(container.querySelector("img")?.getAttribute("src")).toBe("https://example.com/art/1.jpg");
        expect(screen.getByText("1:05")).toBeTruthy();
        expect(screen.getByText("3:20")).toBeTruthy();
    });

    it("is hidden once the page is scrolled", () => {
        const { container } = setup({ isScrolled: true });

        expect(playerRoot(container).className).toBe("GlassCard AudioPlayer hidden");
    });

    it("scrolls long titles (22+ characters)", () => {
        setup({ track: makeTrack(1, { title: "A".repeat(22) }) });

        const heading = screen.getByRole("heading", { level: 2 });
        expect(heading.className).toBe("ScrollContainer CreamColor CenterText");
        expect(heading.querySelector(".ScrollText")?.textContent).toBe("A".repeat(22));
    });

    it("does not scroll short titles", () => {
        setup({ track: makeTrack(1, { title: "Short" }) });

        const heading = screen.getByRole("heading", { level: 2 });
        expect(heading.className).toBe("CreamColor CenterText");
        expect(heading.querySelector(".ScrollText")).toBeNull();
    });

    describe("transport controls", () => {
        it("shows Play when paused and Pause when playing", () => {
            setup({ isPlaying: false });
            expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
            cleanup();

            setup({ isPlaying: true });
            expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
        });

        it("wires each button to its handler", () => {
            const { props } = setup();

            fireEvent.click(screen.getByRole("button", { name: "Play" }));
            fireEvent.click(screen.getByRole("button", { name: "Rewind" }));
            fireEvent.click(screen.getByRole("button", { name: "Fast Forward" }));
            fireEvent.click(screen.getByRole("button", { name: "Shuffle Off" }));
            fireEvent.click(screen.getByRole("button", { name: "Repeat off" }));
            fireEvent.click(screen.getByRole("button", { name: "Mute" }));

            expect(props.onHandleTogglePlay).toHaveBeenCalledTimes(1);
            expect(props.onHandleRewind).toHaveBeenCalledTimes(1);
            expect(props.onHandleFastForward).toHaveBeenCalledTimes(1);
            expect(props.onHandleShuffle).toHaveBeenCalledTimes(1);
            expect(props.onCycleRepeatMode).toHaveBeenCalledTimes(1);
            expect(props.onHandleToggleMute).toHaveBeenCalledTimes(1);
        });

        it("labels each skip button by its icon", () => {
            setup();

            const iconOf = (name: string) => screen.getByRole("button", { name }).querySelector("img")?.getAttribute("src");
            expect(iconOf("Previous")).toBe("/assets/audio_player_icons/skip-prev.svg");
            expect(iconOf("Next")).toBe("/assets/audio_player_icons/skip-next.svg");
        });

        it("wires the skip buttons to their handlers", () => {
            const { props } = setup();

            fireEvent.click(screen.getByRole("button", { name: "Previous" }));
            expect(props.onHandleSkipPrev).toHaveBeenCalledTimes(1);
            expect(props.onHandleSkipNext).not.toHaveBeenCalled();

            fireEvent.click(screen.getByRole("button", { name: "Next" }));
            expect(props.onHandleSkipNext).toHaveBeenCalledTimes(1);
            expect(props.onHandleSkipPrev).toHaveBeenCalledTimes(1);
        });

        it("places the skip buttons around Play: rewind, previous, play, next, fast forward", () => {
            setup();

            const icons = Array.from(document.querySelectorAll(".RowEvenly img")).map((img) =>
                img.getAttribute("src")?.replace("/assets/audio_player_icons/", ""),
            );
            expect(icons.slice(1, 6)).toEqual([
                "rewind.svg",
                "skip-prev.svg",
                "play.svg",
                "skip-next.svg",
                "fast-forward.svg",
            ]);
        });

        it.each([
            ["off", "Repeat off"],
            ["one", "Repeat one"],
            ["all", "Repeat all"],
        ] as const)("repeat mode %s is labelled %s", (repeatMode, label) => {
            setup({ repeatMode });

            expect(screen.getByRole("button", { name: label })).toBeTruthy();
        });

        it("reflects shuffle and mute state in labels", () => {
            setup({ isShuffle: true, isMuted: true });

            expect(screen.getByRole("button", { name: "Shuffle On" })).toBeTruthy();
            expect(screen.getByRole("button", { name: "Unmute" })).toBeTruthy();
        });
    });

    describe("sliders", () => {
        it("the seek slider reflects time and calls onHandleSeek", () => {
            const { props } = setup({ currentTime: 30, duration: 120, progressTrack: 25 });
            const seek = screen.getByLabelText("Seek") as HTMLInputElement;

            expect(seek.max).toBe("120");
            expect(seek.value).toBe("30");
            expect(seek.style.getPropertyValue("--progress")).toBe("25%");

            fireEvent.change(seek, { target: { value: "60" } });
            expect(props.onHandleSeek).toHaveBeenCalledTimes(1);
        });

        it("the volume slider reflects volume and calls onHandleVolumeChange", () => {
            const { props } = setup({ volume: 0.5 });
            const volume = screen.getByLabelText("Volume") as HTMLInputElement;

            expect(volume.value).toBe("0.5");

            fireEvent.change(volume, { target: { value: "0.2" } });
            expect(props.onHandleVolumeChange).toHaveBeenCalledTimes(1);
        });

        it("the volume slider shows 0 while muted", () => {
            setup({ volume: 0.5, isMuted: true });

            expect((screen.getByLabelText("Volume") as HTMLInputElement).value).toBe("0");
        });
    });

    describe("up next button", () => {
        it("calls onHandleUpNextVisibility when clicked", () => {
            const { props } = setup();

            fireEvent.click(screen.getByLabelText("queue"));

            expect(props.onHandleUpNextVisibility).toHaveBeenCalledTimes(1);
        });
    });

    describe("keyboard shortcuts button", () => {
        it("calls onHandleShortcutOverlayVisibility when clicked", () => {
            const { props } = setup();

            fireEvent.click(screen.getByLabelText("keyboard shortcuts"));

            expect(props.onHandleShortcutOverlayVisibility).toHaveBeenCalledTimes(1);
        });
    });

    describe("favorite button", () => {
        it("shows the correct icon and toggles the current track", () => {
            const { props } = setup({ isFavorited: true });
            const button = screen.getByLabelText("favorite");

            expect(button.querySelector("img")?.getAttribute("src")).toBe("/assets/favorite_icons/favorited.svg");

            fireEvent.click(button);
            expect(props.onAddToFavorites).toHaveBeenCalledWith(props.track);
        });
    });

    describe("sleep timer", () => {
        it("shows the moon, filled while the timer runs", () => {
            setup({ isSleepTimerEnabled: true, sleepEndsAt: Date.now() + 60 * 1000 });

            expect(screen.getByLabelText("sleep timer").querySelector("img")?.getAttribute("src")).toBe("/assets/audio_player_icons/moon-filled.svg");
        });
    });

    describe("playlist menu", () => {
        function openMenu() {
            fireEvent.click(screen.getByLabelText("playlist menu"));
        }

        it("is hidden by default and toggled by the playlist button", () => {
            const { container } = setup();
            expect(playlistMenu(container).className).toBe("GlassPanel PopupMenu hidden");

            openMenu();
            expect(playlistMenu(container).className).toBe("GlassPanel PopupMenu");

            openMenu();
            expect(playlistMenu(container).className).toBe("GlassPanel PopupMenu hidden");
        });

        it("closes when clicking outside the menu", () => {
            const { container } = setup();
            openMenu();

            fireEvent.mouseDown(document.body);

            expect(playlistMenu(container).className).toBe("GlassPanel PopupMenu hidden");
        });

        it("stays open when clicking inside the menu", () => {
            const { container } = setup();
            openMenu();

            fireEvent.mouseDown(screen.getByPlaceholderText("Playlist"));

            expect(playlistMenu(container).className).toBe("GlassPanel PopupMenu");
        });

        it("disables create until a non-blank name is entered", () => {
            setup();
            const create = screen.getByText("+") as HTMLButtonElement;
            const nameInput = screen.getByPlaceholderText("Playlist");

            expect(create.disabled).toBe(true);

            fireEvent.change(nameInput, { target: { value: "   " } });
            expect(create.disabled).toBe(true);

            fireEvent.change(nameInput, { target: { value: "Mix" } });
            expect(create.disabled).toBe(false);
        });

        it("creates a playlist with the current track and resets the input", () => {
            const { props } = setup();
            const nameInput = screen.getByPlaceholderText("Playlist") as HTMLInputElement;

            fireEvent.change(nameInput, { target: { value: "Mix" } });
            fireEvent.click(screen.getByText("+"));

            expect(props.onHandleCreatePlaylist).toHaveBeenCalledWith("Mix", props.track);
            expect(nameInput.value).toBe("");
        });

        it("lists existing playlists and adds the current track to one", () => {
            const playlists = [makePlaylist("a", [], "Chill"), makePlaylist("b", [], "Gym")];
            const { props } = setup({ playlists });

            fireEvent.click(screen.getByText("Gym"));

            expect(props.onHandleAddToPlaylist).toHaveBeenCalledWith("b", props.track);
            expect(snackbarText()).toBe("Track added to Gym!");
        });
    });
});
