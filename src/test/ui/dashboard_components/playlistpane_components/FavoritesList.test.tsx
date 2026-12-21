// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import FavoritesList from "../../../../ui/dashboard_components/playlistpane_components/FavoritesList";
import type { TrackObject } from "../../../../types/object_types";
import type { MainListProps } from "../../../../types/prop_types";
import type { LibraryContextType } from "../../../../types/context_types";
import { makeTracks } from "../../../fixtures";
import { splitLibrary, withLibrary } from "../../../library";

function setup(overrides: Partial<MainListProps & LibraryContextType> = {}) {
    const { library, props: own } = splitLibrary<MainListProps>(overrides);
    const props: MainListProps = {
        list: makeTracks(3),
        visible: true,
        onFavoritesList: vi.fn(),
        onDeleteEntry: vi.fn((_list, entry) => (prev: TrackObject[]) => prev.filter((t) => t.track_id !== entry.track_id)),
        ...own,
    };
    const utils = render(<FavoritesList {...props} />, { wrapper: withLibrary(library) });
    return { ...utils, props: { ...props, ...library } };
}

describe("FavoritesList", () => {
    afterEach(() => {
        cleanup();
    });

    it("renders every favorite", () => {
        setup();

        expect(screen.getByText("Track 1")).toBeTruthy();
        expect(screen.getByText("Track 3")).toBeTruthy();
    });

    it("adds the hidden class when not visible", () => {
        const { container } = setup({ visible: false });

        expect(container.querySelector("ul")?.className).toBe("ScrollList hidden");
    });

    it("rows have a more actions menu with a remove option but no favorite button", () => {
        setup({ list: makeTracks(1) });

        fireEvent.click(screen.getByLabelText("More actions for Track 1"));
        expect(screen.getByText("Remove")).toBeTruthy();
        expect(screen.queryByLabelText(/Favorites/)).toBeNull();
    });

    it("plays a track and queues the favorites list", () => {
        const { props } = setup();

        fireEvent.click(screen.getByText("Track 3").closest("button")!);

        expect(props.onHandleFetch).toHaveBeenCalledWith(3);
        expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(2);
        expect(props.onSetTrackQueue).toHaveBeenCalledWith(props.list);
    });

    it("deleting a row updates the favorites list", () => {
        const { props } = setup();

        fireEvent.click(screen.getByLabelText("More actions for Track 3"));
        fireEvent.click(screen.getByText("Remove"));

        const updater = vi.mocked(props.onFavoritesList!).mock.calls[0][0] as (prev: TrackObject[]) => TrackObject[];
        expect(updater(props.list)).toEqual([props.list[0], props.list[1]]);
    });

    it("paginates at 10 favorites per page", () => {
        setup({ list: makeTracks(11) });

        expect(screen.queryByText("Track 11")).toBeNull();
        fireEvent.click(screen.getByAltText("next").closest("button")!);
        expect(screen.getByText("Track 11")).toBeTruthy();
    });

    describe("Clear button", () => {
        it("is hidden when the list is empty or the pane is hidden", () => {
            setup({ list: [] });
            expect(screen.getByText("Clear").style.display).toBe("none");
            cleanup();

            setup({ visible: false });
            expect(screen.getByText("Clear").style.display).toBe("none");
        });

        it("empties favorites and shows a snackbar", () => {
            const { props } = setup();

            fireEvent.click(screen.getByText("Clear"));

            expect(props.onFavoritesList).toHaveBeenCalledWith([]);
            expect(document.getElementById("snackbar")?.textContent).toBe("Favorites cleared!");
        });

        it("asks to clear a queue started from Favorites", () => {
            const onClearQueue = vi.fn();
            setup({ onClearQueue });

            fireEvent.click(screen.getByText("Clear"));

            expect(onClearQueue).toHaveBeenCalledWith("favorites");
        });
    });

    describe("Play All button", () => {
        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("is hidden while the favorites are not the list shown", () => {
            setup({ visible: false });

            expect(screen.getByText("Play All").style.display).toBe("none");
        });

        it("plays from the first favorite when shuffle is off", () => {
            const { props } = setup();

            fireEvent.click(screen.getByText("Play All"));

            expect(props.onHandleFetch).toHaveBeenCalledWith(1);
            expect(props.onSetTrackQueue).toHaveBeenCalledWith(props.list);
            expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
        });

        it("plays from a random favorite when shuffle is on", () => {
            vi.spyOn(Math, "random").mockReturnValue(0.7); // 0.7 of 3 tracks → index 2
            const { props } = setup({ isShuffle: true });

            fireEvent.click(screen.getByText("Play All"));

            expect(props.onHandleFetch).toHaveBeenCalledWith(3);
            expect(props.onSetTrackQueue).toHaveBeenCalledWith(props.list);
            expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(2);
        });
    });
});
