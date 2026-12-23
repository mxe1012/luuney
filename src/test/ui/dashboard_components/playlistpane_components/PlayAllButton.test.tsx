// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import PlayAllButton from "../../../../ui/dashboard_components/playlistpane_components/PlayAllButton";
import type { PlayAllButtonProps } from "../../../../types/prop_types";
import type { LibraryContextType } from "../../../../types/context_types";
import { makeTracks } from "../../../fixtures";
import { splitLibrary, withLibrary } from "../../../library";

function setup(overrides: Partial<PlayAllButtonProps & LibraryContextType> = {}) {
    const { library, props: own } = splitLibrary<PlayAllButtonProps>(overrides);
    const props: PlayAllButtonProps = {
        list: makeTracks(3),
        visible: true,
        ...own,
    };
    const utils = render(<PlayAllButton {...props} />, { wrapper: withLibrary(library) });
    return { ...utils, props: { ...props, ...library } };
}

// found by its text, since a button set to display: none has no accessible name to find it by
function playAll() {
    return screen.getByText("Play All");
}

describe("PlayAllButton", () => {
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    describe("showing", () => {
        it("shows when visible and the list has tracks", () => {
            setup();

            expect(playAll().style.display).toBe("");
        });

        it("hides when its list is not the one shown, even with tracks", () => {
            setup({ visible: false });

            expect(playAll().style.display).toBe("none");
        });

        it("hides when the list is empty", () => {
            setup({ list: [] });

            expect(playAll().style.display).toBe("none");
        });
    });

    describe("playing", () => {
        it("plays from the first track and queues the list when shuffle is off", () => {
            const { props } = setup();

            fireEvent.click(playAll());

            expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 1 }));
            expect(props.onSetTrackQueue).toHaveBeenCalledWith(props.list);
            expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
        });

        it("plays from a random track when shuffle is on", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.4); // 0.4 of 3 tracks → index 1
            const { props } = setup({ isShuffle: true });

            fireEvent.click(playAll());

            expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 2 }));
            expect(props.onSetTrackQueue).toHaveBeenCalledWith(props.list);
            expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(1);
        });

        it("queues the list itself, so the queue can tell which list it came from", () => {
            const { props } = setup();

            fireEvent.click(playAll());

            expect(vi.mocked(props.onSetTrackQueue).mock.calls[0][0]).toBe(props.list);
        });
    });
});
