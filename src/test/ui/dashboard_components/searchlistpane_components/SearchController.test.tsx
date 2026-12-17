// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import SearchController from "../../../../ui/dashboard_components/searchlistpane_components/SearchController";
import type { FilterState } from "../../../../utils/types/object_types";
import type { SearchControllerProps } from "../../../../utils/types/prop_types";
import { genreFilterTypes, sortTypes } from "../../../../utils/helpers";

function makeFilter(options: FilterState["options"]): FilterState {
    return { options, filter: options[0].value, handleFilter: vi.fn() };
}

function setup(overrides: Partial<SearchControllerProps> = {}) {
    const props: SearchControllerProps = {
        searchType: "tracks",
        searchTypes: ["tracks", "artists"],
        searchTrack: "",
        searchArtist: "",
        searchGenreFilters: makeFilter(genreFilterTypes),
        searchSortFilters: makeFilter(sortTypes),
        onHandleSearchTracks: vi.fn().mockResolvedValue(undefined),
        onHandleSearchArtists: vi.fn().mockResolvedValue(undefined),
        onHandleSearchType: vi.fn(),
        ...overrides,
    };
    render(<SearchController {...props} />);
    return props;
}

function input() {
    return screen.getByRole("textbox") as HTMLInputElement;
}

function select(name = "Search type") {
    return screen.getByRole("combobox", { name }) as HTMLSelectElement;
}

describe("SearchController", () => {
    afterEach(() => {
        cleanup();
    });

    describe("in tracks mode", () => {
        it("shows the track query and track placeholder", () => {
            setup({ searchTrack: "lofi", searchArtist: "ignored" });

            expect(input().value).toBe("lofi");
            expect(input().placeholder).toBe("Search Tracks...");
        });

        it("routes typing to onHandleSearchTracks", () => {
            const props = setup();

            fireEvent.change(input(), { target: { value: "jazz" } });

            expect(props.onHandleSearchTracks).toHaveBeenCalledTimes(1);
            expect(props.onHandleSearchArtists).not.toHaveBeenCalled();
        });
    });

    describe("in artists mode", () => {
        it("shows the artist query and artist placeholder", () => {
            setup({ searchType: "artists", searchTrack: "ignored", searchArtist: "dj" });

            expect(input().value).toBe("dj");
            expect(input().placeholder).toBe("Search Artists...");
        });

        it("routes typing to onHandleSearchArtists", () => {
            const props = setup({ searchType: "artists" });

            fireEvent.change(input(), { target: { value: "bjork" } });

            expect(props.onHandleSearchArtists).toHaveBeenCalledTimes(1);
            expect(props.onHandleSearchTracks).not.toHaveBeenCalled();
        });
    });

    it("offers Tracks and Artists options and reflects the current type", () => {
        setup({ searchType: "artists" });

        const options = Array.from(select().options).map((o) => [o.value, o.textContent]);
        expect(options).toEqual([
            ["tracks", "Tracks"],
            ["artists", "Artists"],
        ]);
        expect(select().value).toBe("artists");
    });

    it("calls onHandleSearchType when the type changes", () => {
        const props = setup();

        fireEvent.change(select(), { target: { value: "artists" } });

        expect(props.onHandleSearchType).toHaveBeenCalledTimes(1);
    });

    describe("genre and sort", () => {
        it("shows both, starting on All Genres and Relevant", () => {
            setup();

            expect(select("Genre filter").value).toBe("");
            expect(select("Genre filter").options).toHaveLength(genreFilterTypes.length);
            expect(Array.from(select("Sort by").options).map((o) => o.textContent)).toEqual(["Relevant", "Popular", "Recent"]);
        });

        it("shows both in artists mode too, since artist search can be filtered and sorted", () => {
            setup({ searchType: "artists" });

            expect(screen.getByRole("combobox", { name: "Genre filter" })).toBeTruthy();
            expect(screen.getByRole("combobox", { name: "Sort by" })).toBeTruthy();
        });

        it("calls each filter's handler when it changes", () => {
            const props = setup();

            fireEvent.change(select("Genre filter"), { target: { value: "Rock" } });
            fireEvent.change(select("Sort by"), { target: { value: "popular" } });

            expect(props.searchGenreFilters.handleFilter).toHaveBeenCalledTimes(1);
            expect(props.searchSortFilters.handleFilter).toHaveBeenCalledTimes(1);
        });
    });
});
