// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen, act } from "@testing-library/react";
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import ExtraArtistListPane from "../../../ui/dashboard_components/ExtraArtistListPane";
import type { ExtraArtistListPaneProps } from "../../../types/prop_types";
import type { LibraryContextType } from "../../../types/context_types";
import { fetchUserTracksByID } from "../../../utils/data";
import { makeApiTrack, makeArtist } from "../../fixtures";
import { splitLibrary, withLibrary } from "../../library";

vi.mock("../../../utils/data", () => ({
    fetchUserTracksByID: vi.fn(),
}));

const mockFetchUserTracksByID = vi.mocked(fetchUserTracksByID);

function setup(overrides: Partial<ExtraArtistListPaneProps & LibraryContextType> = {}) {
    const { library, props: own } = splitLibrary<ExtraArtistListPaneProps>(overrides);
    const props: ExtraArtistListPaneProps = {
        list: [makeArtist(1), makeArtist(2), makeArtist(3)],
        heading: "Top Artists",
        isLoaded: true,
        ...own,
    };
    const utils = render(<ExtraArtistListPane {...props} />, { wrapper: withLibrary(library) });
    return { ...utils, props: { ...props, ...library } };
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

async function clickArtist(name: string) {
    await act(async () => {
        fireEvent.click(screen.getByText(name).closest("button")!);
    });
}

describe("ExtraArtistListPane", () => {
    beforeEach(() => {
        mockFetchUserTracksByID.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
    });

    it("shows a skeleton instead of content while loading", () => {
        const { container } = setup({ isLoaded: false });

        expect(container.querySelector(".skeleton-heading")).not.toBeNull();
        expect(screen.queryByText("Top Artists")).toBeNull();
        expect(screen.queryByText("Artist 1")).toBeNull();
    });

    it("shows the heading and each artist's name, handle and track count once loaded", () => {
        setup({ list: [makeArtist(1, { track_count: 1 }), makeArtist(2, { track_count: 12 })] });

        expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Top Artists");
        expect(screen.getByText("Artist 1")).toBeTruthy();
        expect(screen.getByText("artist1")).toBeTruthy();
        expect(screen.getByText("1 track")).toBeTruthy();
        expect(screen.getByText("12 tracks")).toBeTruthy();
    });

    it("plays the artist's tracks from the first one, with the rest queued", async () => {
        mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(11), makeApiTrack(12)] });
        const { props } = setup();

        await clickArtist("Artist 2");

        expect(mockFetchUserTracksByID).toHaveBeenCalledWith(2);
        expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 11 }));
        expect(props.onIsPlaying).toHaveBeenCalledWith(false);
        expect(props.onSetCurrentTrackIndex).toHaveBeenCalledWith(0);
        expect(vi.mocked(props.onSetTrackQueue).mock.calls[0][0].map((track) => track.track_id)).toEqual([11, 12]);
    });

    it("leaves out tracks that can't be streamed", async () => {
        mockFetchUserTracksByID.mockResolvedValue({ data: [makeApiTrack(11, { stream: {} }), makeApiTrack(12)] });
        const { props } = setup();

        await clickArtist("Artist 1");

        expect(props.onHandleFetch).toHaveBeenCalledWith(expect.objectContaining({ track_id: 12 }));
        expect(vi.mocked(props.onSetTrackQueue).mock.calls[0][0].map((track) => track.track_id)).toEqual([12]);
    });

    it("plays nothing and says so when the artist has no playable tracks", async () => {
        mockFetchUserTracksByID.mockResolvedValue({ data: [] });
        const { props } = setup();

        await clickArtist("Artist 1");

        expect(props.onHandleFetch).not.toHaveBeenCalled();
        expect(props.onSetTrackQueue).not.toHaveBeenCalled();
        expect(snackbarText()).toBeTruthy();
    });

    it("plays nothing and says so when the tracks can't be loaded", async () => {
        mockFetchUserTracksByID.mockRejectedValue(new Error("down"));
        const { props } = setup();

        await clickArtist("Artist 1");

        expect(props.onHandleFetch).not.toHaveBeenCalled();
        expect(props.onSetTrackQueue).not.toHaveBeenCalled();
        expect(snackbarText()).toBeTruthy();
    });

    it("paginates ten artists at a time", () => {
        setup({ list: Array.from({ length: 12 }, (_, i) => makeArtist(i + 1)) });

        expect(screen.getByText("1 / 2")).toBeTruthy();
        expect(screen.queryByText("Artist 11")).toBeNull();
        fireEvent.click(screen.getByAltText("next").closest("button")!);
        expect(screen.getByText("Artist 11")).toBeTruthy();
    });
});
