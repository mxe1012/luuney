// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { useTheme } from "../../hooks/useTheme";

function themeColor() {
    return document.querySelector('meta[name="theme-color"]')?.getAttribute("content");
}

describe("useTheme", () => {
    beforeEach(() => {
        localStorage.clear();
        delete document.documentElement.dataset.theme;
        document.head.innerHTML = '<meta name="theme-color" content="#241637">';
    });

    afterEach(() => {
        cleanup();
    });

    it("starts on Dusk and sets it on the page", () => {
        const { result } = renderHook(() => useTheme());

        expect(result.current[0]).toBe("dusk");
        expect(document.documentElement.dataset.theme).toBe("dusk");
        expect(themeColor()).toBe("#241637");
    });

    it("switches the page, the toolbar color and the saved value to Dawn", () => {
        const { result } = renderHook(() => useTheme());

        act(() => result.current[1]("dawn"));

        expect(result.current[0]).toBe("dawn");
        expect(document.documentElement.dataset.theme).toBe("dawn");
        expect(themeColor()).toBe("#4a1c30");
        expect(localStorage.getItem("user_theme")).toBe('"dawn"');
    });

    it("restores the saved theme", () => {
        localStorage.setItem("user_theme", '"dawn"');

        const { result } = renderHook(() => useTheme());

        expect(result.current[0]).toBe("dawn");
        expect(document.documentElement.dataset.theme).toBe("dawn");
    });
});
