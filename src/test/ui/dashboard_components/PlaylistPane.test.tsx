// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import PlaylistPane from "../../../ui/dashboard_components/PlaylistPane";
import type { TrackObject } from "../../../types/object_types";
import type { PlaylistPaneProps } from "../../../types/prop_types";
import type { LibraryContextType } from "../../../types/context_types";
import { makePlaylist, makeTrack } from "../../fixtures";
import { splitLibrary, withLibrary } from "../../library";

function setup(overrides: Partial<PlaylistPaneProps & LibraryContextType> = {}) {
    const { library, props: own } = splitLibrary<PlaylistPaneProps>(overrides);
    const props: PlaylistPaneProps = {
        recents: [makeTrack(1)],
        favorites: [makeTrack(2)],
        playlist: [makePlaylist("p1", [makeTrack(3)], "Road Trip")],
        onRecentsList: vi.fn(),
        onFavoritesList: vi.fn(),
        onSetPlaylist: vi.fn(),
        onHandleRenamePlaylist: vi.fn(),
        onDeleteEntry: vi.fn(() => (prev: TrackObject[]) => prev),
        onClearList: vi.fn(),
        onDeletePlaylist: vi.fn(() => () => []),
        onDeletePlaylistEntry: vi.fn(),
        ...own,
    };
    const utils = render(<PlaylistPane {...props} />, { wrapper: withLibrary(library) });
    return { ...utils, props: { ...props, ...library } };
}

// The sub-lists are always mounted; "hidden" controls which one is shown.
function isShown(text: string) {
    const list = screen.getByText(text).closest("ul");
    return !!list && !list.className.includes("hidden");
}

describe("PlaylistPane", () => {
    afterEach(() => {
        cleanup();
    });

    it("starts with Recents shown and every other list hidden", () => {
        setup();

        expect(isShown("Track 1")).toBe(true);
        expect(isShown("Track 2")).toBe(false);
        expect(isShown("Road Trip")).toBe(false);
    });

    it("the Recents tab shows only recents", () => {
        setup();

        fireEvent.click(screen.getByText("Recents"));

        expect(isShown("Track 1")).toBe(true);
        expect(isShown("Track 2")).toBe(false);
        expect(isShown("Road Trip")).toBe(false);
    });

    it("the Favorites tab shows only favorites", () => {
        setup();

        fireEvent.click(screen.getByText("Favorites"));

        expect(isShown("Track 1")).toBe(false);
        expect(isShown("Track 2")).toBe(true);
    });

    it("the Playlists tab shows the playlist folders", () => {
        setup();

        fireEvent.click(screen.getByText("Playlists"));

        expect(isShown("Road Trip")).toBe(true);
        expect(isShown("Track 1")).toBe(false);
    });

    it("opening a playlist shows its tracks and turns the tab into '< Back'", () => {
        setup();

        fireEvent.click(screen.getByText("Playlists"));
        fireEvent.click(screen.getByText("Road Trip").closest("button")!);

        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Road Trip");
        expect(screen.getByText("Track 3")).toBeTruthy();
        expect(screen.getByText("< Back")).toBeTruthy();
    });

    it("'< Back' returns to the folder list", () => {
        setup();

        fireEvent.click(screen.getByText("Playlists"));
        fireEvent.click(screen.getByText("Road Trip").closest("button")!);
        fireEvent.click(screen.getByText("< Back"));

        expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Create Playlist");
        expect(isShown("Road Trip")).toBe(true);
        expect(screen.getByText("Playlists")).toBeTruthy();
    });

    it("switching to another tab closes an open playlist", () => {
        setup();

        fireEvent.click(screen.getByText("Playlists"));
        fireEvent.click(screen.getByText("Road Trip").closest("button")!);
        fireEvent.click(screen.getByText("Recents"));

        expect(screen.queryByText("< Back")).toBeNull();
        expect(isShown("Track 1")).toBe(true);
    });

    describe("Play All", () => {
        // every Play All button stays mounted, so only those not set to display: none count
        function shownPlayAllCount() {
            return screen.queryAllByText("Play All").filter((button) => button.style.display !== "none").length;
        }

        it("shows no Play All on the Recents tab, even with favorites", () => {
            setup();

            expect(shownPlayAllCount()).toBe(0);
        });

        it("shows one Play All on the Favorites tab", () => {
            setup();

            fireEvent.click(screen.getByText("Favorites"));

            expect(shownPlayAllCount()).toBe(1);
        });

        it("shows no Play All on the list of playlists", () => {
            setup();

            fireEvent.click(screen.getByText("Playlists"));

            expect(shownPlayAllCount()).toBe(0);
        });

        it("shows only the open playlist's Play All, which plays that playlist", () => {
            const { props } = setup();

            fireEvent.click(screen.getByText("Playlists"));
            fireEvent.click(screen.getByText("Road Trip").closest("button")!);

            const shown = screen.getAllByText("Play All").filter((button) => button.style.display !== "none");
            expect(shown).toHaveLength(1);

            fireEvent.click(shown[0]);
            expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 3 }));
            expect(vi.mocked(props.onSetTrackQueue).mock.calls[0][0]).toBe(props.playlist[0].tracks);
        });
    });
});
