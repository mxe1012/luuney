// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import ListFooter from "../../../../ui/dashboard_components/playlistpane_components/ListFooter";
import type { ListFooterProps } from "../../../../types/prop_types";
import { makeLibrary, withLibrary } from "../../../library";
import { makeTracks } from "../../../fixtures";

function makePagination(overrides: Partial<ListFooterProps["pagination"]> = {}): ListFooterProps["pagination"] {
    return { page: 0, pageCount: 1, prev: vi.fn(), hasPrev: false, next: vi.fn(), hasNext: false, ...overrides };
}

function setup(overrides: Partial<ListFooterProps> = {}) {
    const props: ListFooterProps = {
        pagination: makePagination(),
        visible: true,
        itemCount: 3,
        clearMessage: "Recents cleared!",
        onClear: vi.fn(),
        ...overrides,
    };
    const utils = render(<ListFooter {...props} />, { wrapper: withLibrary(makeLibrary()) });
    return { ...utils, props };
}

// found by text, since a button set to display: none has no accessible name to find it by
function clearButton() {
    return screen.getByText("Clear");
}

function snackbarText() {
    return document.getElementById("snackbar")?.textContent;
}

describe("ListFooter", () => {
    afterEach(() => {
        cleanup();
    });

    describe("pagination", () => {
        it("shows the page controls when there is more than one page", () => {
            setup({ pagination: makePagination({ page: 1, pageCount: 3, hasPrev: true, hasNext: true }) });

            expect(screen.getByText("2 / 3")).toBeTruthy();
        });

        it("hides the page controls while its list is not shown", () => {
            setup({ visible: false, pagination: makePagination({ pageCount: 3 }) });

            expect(screen.queryByText("1 / 3")).toBeNull();
        });

        it("moves between pages", () => {
            const pagination = makePagination({ page: 1, pageCount: 3, hasPrev: true, hasNext: true });
            setup({ pagination });

            fireEvent.click(screen.getByAltText("next"));
            fireEvent.click(screen.getByAltText("prev"));

            expect(pagination.next).toHaveBeenCalledTimes(1);
            expect(pagination.prev).toHaveBeenCalledTimes(1);
        });
    });

    describe("clear", () => {
        it("shows when its list is shown and has items", () => {
            setup();

            expect(clearButton().style.display).toBe("");
        });

        it("hides while its list is not shown", () => {
            setup({ visible: false });

            expect(clearButton().style.display).toBe("none");
        });

        it("hides when the list is empty", () => {
            setup({ itemCount: 0 });

            expect(clearButton().style.display).toBe("none");
        });

        it("clears the list and says so", () => {
            const { props } = setup({ clearMessage: "Favorites cleared!" });

            fireEvent.click(clearButton());

            expect(props.onClear).toHaveBeenCalledTimes(1);
            expect(snackbarText()).toBe("Favorites cleared!");
        });
    });

    describe("play all", () => {
        it("shows Play All for a list of tracks", () => {
            setup({ playAllList: makeTracks(3) });

            expect(screen.getByText("Play All").style.display).toBe("");
        });

        it("hides Play All with the rest of the footer while its list is not shown", () => {
            setup({ playAllList: makeTracks(3), visible: false });

            expect(screen.getByText("Play All").style.display).toBe("none");
        });

        it("has no Play All without a list of tracks", () => {
            setup();

            expect(screen.queryByText("Play All")).toBeNull();
        });
    });
});
