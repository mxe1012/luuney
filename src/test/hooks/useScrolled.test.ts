// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import useScrolled from "../../hooks/useScrolled";

function scrollTo(y: number) {
    Object.defineProperty(document.documentElement, "scrollTop", { configurable: true, value: y });
    act(() => {
        window.dispatchEvent(new Event("scroll"));
    });
}

describe("useScrolled", () => {
    afterEach(() => {
        Reflect.deleteProperty(document.documentElement, "scrollTop");
        cleanup();
        vi.restoreAllMocks();
    });

    it("is not scrolled before the page scrolls", () => {
        const { result } = renderHook(() => useScrolled(555));

        expect(result.current.isScrolled).toBe(false);
    });

    it("is scrolled only once the page is past the threshold", () => {
        const { result } = renderHook(() => useScrolled(555));

        scrollTo(555);
        expect(result.current.isScrolled).toBe(false);

        scrollTo(556);
        expect(result.current.isScrolled).toBe(true);
    });

    it("stops being scrolled when the page scrolls back up", () => {
        const { result } = renderHook(() => useScrolled(555));

        scrollTo(800);
        scrollTo(100);

        expect(result.current.isScrolled).toBe(false);
    });

    it("uses a new threshold once it changes", () => {
        const { result, rerender } = renderHook(({ threshold }) => useScrolled(threshold), {
            initialProps: { threshold: 555 },
        });

        rerender({ threshold: 100 });
        scrollTo(200);

        expect(result.current.isScrolled).toBe(true);
    });

    it("stops listening once unmounted", () => {
        const removeListener = vi.spyOn(window, "removeEventListener");
        const { unmount } = renderHook(() => useScrolled(555));

        unmount();

        expect(removeListener).toHaveBeenCalledWith("scroll", expect.any(Function));
    });
});
