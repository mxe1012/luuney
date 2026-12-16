// @vitest-environment jsdom
import { render, cleanup, screen } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import ShortcutHelpOverlay from "../../../../ui/dashboard_components/audioplayer_components/ShortcutHelpOverlay";

function root(container: HTMLElement) {
    return container.querySelector(".ShortcutOverlay") as HTMLElement;
}

describe("ShortcutHelpOverlay", () => {
    afterEach(() => {
        cleanup();
    });

    it("is hidden unless isShortcutOverlayVisible is true", () => {
        const { container, rerender } = render(<ShortcutHelpOverlay isShortcutOverlayVisible={false} />);
        expect(root(container).className).toBe("GlassCard NoBg ShortcutOverlay hidden");

        rerender(<ShortcutHelpOverlay isShortcutOverlayVisible={true} />);
        expect(root(container).className).toBe("GlassCard NoBg ShortcutOverlay");
    });

    it("shows the heading", () => {
        render(<ShortcutHelpOverlay isShortcutOverlayVisible={true} />);

        expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Keyboard Shortcuts");
    });

    it("lists every shortcut, each on its own line", () => {
        const { container } = render(<ShortcutHelpOverlay isShortcutOverlayVisible={true} />);
        const text = root(container).querySelector("p") as HTMLElement;

        for (const line of [
            "Space - Play/Pause",
            "← / → - Seek 10 Seconds",
            "M - Mute/Unmute",
            "Minus Key - Volume Down",
            "Plus Key (or = ) - Volume Up",
            "P - Previous Track",
            "N - Next Track",
            "F - Favorite/Unfavorite Track",
            "Q - Toggle Queue",
            "R - Cycle Repeat Modes",
            "S - Toggle Shuffle",
            "E - Toggle Equalizer",
            "1 to 5 - Play a Track in the Queue",
            "? (or / ) - Toggle Shortcut Help",
        ]) {
            expect(text.textContent).toContain(line);
        }
        expect(text.querySelectorAll("br")).toHaveLength(14);
    });
});
