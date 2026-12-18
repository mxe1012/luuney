// @vitest-environment jsdom
import { render, cleanup, act } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import OfflineNotice from "../../ui/OfflineNotice";
import SnackbarProvider from "../../hooks/SnackbarContext";

const OFFLINE_MESSAGE = "You are offline!\nConnect to a network.";

function render_() {
    return render(<OfflineNotice />, { wrapper: SnackbarProvider });
}

function snackbar() {
    return document.getElementById("snackbar") as HTMLElement;
}

describe("OfflineNotice", () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        cleanup();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("renders nothing of its own", () => {
        const { container } = render(<OfflineNotice />, { wrapper: SnackbarProvider });

        // only the provider's snackbar is rendered
        expect(container.children).toHaveLength(1);
        expect(container.firstElementChild?.id).toBe("snackbar");
    });

    it("shows no notice when starting online", () => {
        render_();

        expect(snackbar().className).toBe("GlassPanel");
    });

    it("shows a persistent offline notice when starting offline", () => {
        vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
        render_();

        expect(snackbar().textContent).toBe(OFFLINE_MESSAGE);
        act(() => vi.advanceTimersByTime(60_000));
        expect(snackbar().className).toBe("GlassPanel show");
    });

    it("reacts to going offline and back online", () => {
        render_();

        act(() => {
            window.dispatchEvent(new Event("offline"));
        });
        expect(snackbar().className).toBe("GlassPanel show");
        expect(snackbar().textContent).toBe(OFFLINE_MESSAGE);

        act(() => {
            window.dispatchEvent(new Event("online"));
        });
        expect(snackbar().className).toBe("GlassPanel");
    });

    it("stops listening once unmounted", () => {
        const removeListener = vi.spyOn(window, "removeEventListener");
        const { unmount } = render_();

        unmount();

        expect(removeListener).toHaveBeenCalledWith("offline", expect.any(Function));
        expect(removeListener).toHaveBeenCalledWith("online", expect.any(Function));
    });
});
