// @vitest-environment jsdom
import { renderHook, act, cleanup } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useFeed } from "../../hooks/useFeed";
import SnackbarProvider from "../../hooks/SnackbarContext";

// a load that waits until the test settles it, to control when a response arrives
function deferred<T>() {
    let resolve: (value: T[]) => void = () => {};
    let reject: (reason: unknown) => void = () => {};
    const promise = new Promise<T[]>((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
}

function setup<T>(initialKey: string, load: (key: string) => Promise<T[]>, errorDuration?: number) {
    return renderHook(
        ({ feedKey }) => useFeed(feedKey, () => load(feedKey), { errorMessage: "Feed failed.", errorDuration }),
        { wrapper: SnackbarProvider, initialProps: { feedKey: initialKey } },
    );
}

async function settle() {
    await act(async () => {});
}

function snackbar() {
    return document.getElementById("snackbar") as HTMLElement;
}

describe("useFeed", () => {
    beforeEach(() => {
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("loads on mount and counts as loaded once the result arrives", async () => {
        const load = deferred<number>();
        const { result } = setup("a", () => load.promise);

        expect(result.current).toEqual({ list: [], isLoaded: false, hasFailed: false });

        await act(async () => load.resolve([1, 2]));

        expect(result.current).toEqual({ list: [1, 2], isLoaded: true, hasFailed: false });
    });

    it("reloads only when the key changes", async () => {
        const load = vi.fn(async (key: string) => [key]);
        const { result, rerender } = setup("a", load);
        await settle();

        rerender({ feedKey: "a" });
        await settle();
        expect(load).toHaveBeenCalledTimes(1);

        rerender({ feedKey: "b" });
        expect(result.current.isLoaded).toBe(false);
        await settle();

        expect(load).toHaveBeenCalledTimes(2);
        expect(load).toHaveBeenLastCalledWith("b");
        expect(result.current).toEqual({ list: ["b"], isLoaded: true, hasFailed: false });
    });

    it("drops a result for a key that has since changed", async () => {
        const first = deferred<string>();
        const second = deferred<string>();
        const { result, rerender } = setup("a", (key) => (key === "a" ? first.promise : second.promise));

        rerender({ feedKey: "b" });
        await act(async () => second.resolve(["b"]));
        await act(async () => first.resolve(["a"]));

        expect(result.current).toEqual({ list: ["b"], isLoaded: true, hasFailed: false });
    });

    it("drops a result that arrives after unmounting", async () => {
        const load = deferred<number>();
        const { unmount } = setup("a", () => load.promise);

        unmount();
        await act(async () => load.reject(new Error("down")));

        expect(console.error).not.toHaveBeenCalled();
    });

    it("counts a failed load as loaded, keeps the previous list, and shows the error", async () => {
        const load = vi.fn(async (key: string) => {
            if (key === "b") throw new Error("down");
            return [key];
        });
        const { result, rerender } = setup("a", load);
        await settle();

        rerender({ feedKey: "b" });
        await settle();

        expect(result.current).toEqual({ list: ["a"], isLoaded: true, hasFailed: true });
        expect(snackbar().textContent).toBe("Feed failed.");
        expect(console.error).toHaveBeenCalledWith(new Error("down"));
    });

    it("clears the failure once a later load succeeds", async () => {
        const load = vi.fn(async (key: string) => {
            if (key === "a") throw new Error("down");
            return [key];
        });
        const { result, rerender } = setup("a", load);
        await settle();
        expect(result.current.hasFailed).toBe(true);

        rerender({ feedKey: "b" });
        await settle();

        expect(result.current).toEqual({ list: ["b"], isLoaded: true, hasFailed: false });
    });

    it("shows the error for the given duration", async () => {
        vi.useFakeTimers();
        setup("a", async () => { throw new Error("down"); }, 8000);
        await settle();

        act(() => vi.advanceTimersByTime(7000));
        expect(snackbar().className).toBe("GlassPanel show");
        act(() => vi.advanceTimersByTime(1500));
        expect(snackbar().className).toBe("GlassPanel");
    });
});
