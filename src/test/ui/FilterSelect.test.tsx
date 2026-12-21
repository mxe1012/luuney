// @vitest-environment jsdom
import { render, cleanup, fireEvent, screen } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import FilterSelect from "../../ui/FilterSelect";
import type { FilterSelectProps } from "../../types/prop_types";

const OPTIONS = [
    { value: "", label: "All Genres" },
    { value: "Rock", label: "Rock" },
    { value: "Drum & Bass", label: "Drum & Bass" },
];

function setup(overrides: Partial<FilterSelectProps> = {}) {
    const props: FilterSelectProps = {
        value: "",
        options: OPTIONS,
        label: "Genre filter",
        onChange: vi.fn(),
        ...overrides,
    };
    const utils = render(<FilterSelect {...props} />);
    return { ...utils, props, select: screen.getByRole("combobox", { name: props.label }) as HTMLSelectElement };
}

describe("FilterSelect", () => {
    afterEach(() => {
        cleanup();
    });

    it("is found by its label", () => {
        const { select } = setup({ label: "Sort by" });

        expect(select.getAttribute("aria-label")).toBe("Sort by");
    });

    it("lists every option in order, by label and value", () => {
        const { select } = setup();

        expect(Array.from(select.options).map((option) => [option.value, option.text])).toEqual([
            ["", "All Genres"],
            ["Rock", "Rock"],
            ["Drum & Bass", "Drum & Bass"],
        ]);
    });

    it("shows the given value as selected", () => {
        const { select } = setup({ value: "Rock" });

        expect(select.value).toBe("Rock");
    });

    it("passes a change to onChange with the chosen value", () => {
        // read during the change, since React puts a controlled select back to its value afterwards
        const chosen: string[] = [];
        const onChange = vi.fn((e: { target: HTMLSelectElement }) => { chosen.push(e.target.value); });
        const { select } = setup({ onChange });

        fireEvent.change(select, { target: { value: "Drum & Bass" } });

        expect(onChange).toHaveBeenCalledTimes(1);
        expect(chosen).toEqual(["Drum & Bass"]);
    });

    it("is a pill button by default", () => {
        const { select } = setup();

        expect(select.className).toBe("PillButton");
    });

    it("takes another class, such as the search pane's", () => {
        const { select } = setup({ className: "PillButton Search" });

        expect(select.className).toBe("PillButton Search");
    });

    it("renders no options for an empty list", () => {
        const { select } = setup({ options: [] });

        expect(select.options).toHaveLength(0);
    });
});
