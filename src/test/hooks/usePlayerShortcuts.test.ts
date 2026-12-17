// @vitest-environment jsdom
import { renderHook, cleanup, fireEvent } from "@testing-library/react";
import { describe, it, expect, afterEach, vi } from "vitest";
import { usePlayerShortcuts } from "../../hooks/usePlayerShortcuts";
import type { TrackObject } from "../../utils/types/object_types";
import type { PlayerShortcutHandlers } from "../../utils/types/handler_types";
import { makeTrack } from "../fixtures";

function makeHandlers(): PlayerShortcutHandlers {
    return {
        onTogglePlay: vi.fn(),
        onToggleMute: vi.fn(),
        onChangeVolume: vi.fn(),
        onRewind: vi.fn(),
        onFastForward: vi.fn(),
        onSkipNext: vi.fn(),
        onSkipPrev: vi.fn(),
        onAddToFavorites: vi.fn(),
        onToggleUpNextVisible: vi.fn(),
        onToggleShortcutOverlay: vi.fn(),
        onQueueShortcut: vi.fn(),
        onCycleRepeatMode: vi.fn(),
        onToggleShuffle: vi.fn(),
        onToggleEqualizer: vi.fn(),
    };
}

function render(handlers = makeHandlers(), track: TrackObject = makeTrack(1)) {
    const hook = renderHook((props) => usePlayerShortcuts(props.handlers, props.track), { initialProps: { handlers, track } });
    return { ...hook, handlers, track };
}

function press(key: string, options: { target?: Element; repeat?: boolean; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean } = {}) {
    const { target = document.body, ...rest } = options;
    return fireEvent.keyDown(target, { key, ...rest });
}

function addElement<K extends keyof HTMLElementTagNameMap>(tag: K, setup?: (element: HTMLElementTagNameMap[K]) => void) {
    const element = document.createElement(tag);
    setup?.(element);
    return document.body.appendChild(element);
}

describe("usePlayerShortcuts", () => {
    afterEach(() => {
        cleanup();
        document.body.innerHTML = "";
        vi.restoreAllMocks();
    });

    it("space toggles playback and stops the page from scrolling", () => {
        const { handlers } = render();

        const notPrevented = press(" ");

        expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1);
        expect(notPrevented).toBe(false);
    });

    it("holding space does not toggle repeatedly, but still stops the page from scrolling", () => {
        const { handlers } = render();

        const notPrevented = press(" ", { repeat: true });

        expect(handlers.onTogglePlay).not.toHaveBeenCalled();
        expect(notPrevented).toBe(false);
    });

    it("M and m toggle mute, but not while held", () => {
        const { handlers } = render();

        press("m");
        press("M");
        press("m", { repeat: true });

        expect(handlers.onToggleMute).toHaveBeenCalledTimes(2);
    });

    it("+ and = raise the volume and - lowers it, by 0.05", () => {
        const { handlers } = render();

        press("+");
        press("=");
        press("-");

        expect(vi.mocked(handlers.onChangeVolume).mock.calls).toEqual([[0.05], [0.05], [-0.05]]);
    });

    it("the arrow keys seek, and keep seeking while held", () => {
        const { handlers } = render();

        press("ArrowLeft");
        press("ArrowRight");
        press("ArrowRight", { repeat: true });

        expect(handlers.onRewind).toHaveBeenCalledTimes(1);
        expect(handlers.onFastForward).toHaveBeenCalledTimes(2);
    });

    it("N and n skip to the next track and P and p go back, but not while held", () => {
        const { handlers } = render();

        press("n");
        press("N");
        press("n", { repeat: true });
        press("p");
        press("P");
        press("p", { repeat: true });

        expect(handlers.onSkipNext).toHaveBeenCalledTimes(2);
        expect(handlers.onSkipPrev).toHaveBeenCalledTimes(2);
    });

    it("F and f favorite the playing track, but not while held", () => {
        const track = makeTrack(7);
        const { handlers } = render(makeHandlers(), track);

        press("f");
        press("F");
        press("f", { repeat: true });

        expect(handlers.onAddToFavorites).toHaveBeenCalledTimes(2);
        expect(handlers.onAddToFavorites).toHaveBeenCalledWith(track);
    });

    it("F favorites the track playing now, not the one from the first render", () => {
        const { rerender, handlers } = render(makeHandlers(), makeTrack(1));
        const next = makeTrack(2);

        rerender({ handlers, track: next });
        press("f");

        expect(handlers.onAddToFavorites).toHaveBeenCalledWith(next);
    });

    it("Q and q toggle the queue panel, but not while held", () => {
        const { handlers } = render();

        press("q");
        press("Q");
        press("q", { repeat: true });

        expect(handlers.onToggleUpNextVisible).toHaveBeenCalledTimes(2);

        // it is given an updater that flips the panel's visibility
        const toggle = vi.mocked(handlers.onToggleUpNextVisible).mock.calls[0][0] as (visible: boolean) => boolean;
        expect(toggle(false)).toBe(true);
        expect(toggle(true)).toBe(false);
    });

    it("1 to 5 play that track in the queue, but not while held", () => {
        const { handlers } = render();

        for (const key of ["1", "2", "3", "4", "5"]) press(key);
        press("3", { repeat: true });

        expect(vi.mocked(handlers.onQueueShortcut).mock.calls).toEqual([[1], [2], [3], [4], [5]]);
    });

    it("0, 6 and Space don't count as queue numbers", () => {
        const { handlers } = render();

        press("0");
        press("6");
        press(" ");

        expect(handlers.onQueueShortcut).not.toHaveBeenCalled();
        expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1);
    });

    it("? and / toggle the shortcut help, but not while held, and stop the browser's own / shortcut", () => {
        const { handlers } = render();

        const questionNotPrevented = press("?");
        const slashNotPrevented = press("/");
        const heldNotPrevented = press("?", { repeat: true });

        expect(handlers.onToggleShortcutOverlay).toHaveBeenCalledTimes(2);
        // a held key still stops the browser's quick find from opening
        expect([questionNotPrevented, slashNotPrevented, heldNotPrevented]).toEqual([false, false, false]);

        // it is given an updater that flips the help's visibility
        const toggle = vi.mocked(handlers.onToggleShortcutOverlay).mock.calls[0][0] as (visible: boolean) => boolean;
        expect(toggle(false)).toBe(true);
        expect(toggle(true)).toBe(false);
    });

    it("a focused slider keeps N, P and F", () => {
        const { handlers } = render();
        const slider = addElement("input", (input) => { input.type = "range"; });

        press("n", { target: slider });
        press("p", { target: slider });
        press("f", { target: slider });
        press("q", { target: slider });
        press("2", { target: slider });
        press("?", { target: slider });

        expect(handlers.onToggleShortcutOverlay).toHaveBeenCalledTimes(1);

        expect(handlers.onQueueShortcut).toHaveBeenCalledWith(2);

        expect(handlers.onToggleUpNextVisible).toHaveBeenCalledTimes(1);
        expect(handlers.onSkipNext).toHaveBeenCalledTimes(1);
        expect(handlers.onSkipPrev).toHaveBeenCalledTimes(1);
        expect(handlers.onAddToFavorites).toHaveBeenCalledTimes(1);
    });

    it("a focused slider keeps the volume keys but not the arrow keys", () => {
        const { handlers } = render();
        const slider = addElement("input", (input) => { input.type = "range"; });

        press("-", { target: slider });
        press("ArrowLeft", { target: slider });
        press("ArrowRight", { target: slider });

        expect(handlers.onChangeVolume).toHaveBeenCalledWith(-0.05);
        expect(handlers.onRewind).not.toHaveBeenCalled();
        expect(handlers.onFastForward).not.toHaveBeenCalled();
    });

    it("ignores keys typed into text fields, text areas, selects and editable content", () => {
        const { handlers } = render();
        const targets = [
            addElement("input"),
            addElement("textarea"),
            addElement("select"),
            // jsdom doesn't compute isContentEditable from the attribute, so set it directly
            addElement("div", (div) => { Object.defineProperty(div, "isContentEditable", { value: true }); }),
        ];

        for (const target of targets) {
            press(" ", { target });
            press("m", { target });
            press("-", { target });
            press("ArrowRight", { target });
            press("n", { target });
            press("p", { target });
            press("f", { target });
            press("q", { target });
            press("1", { target });
            press("?", { target });
            press("/", { target });
        }

        for (const handler of Object.values(handlers)) expect(handler).not.toHaveBeenCalled();
    });

    it("leaves browser shortcuts with Ctrl, Cmd or Alt alone", () => {
        const { handlers } = render();

        press("m", { ctrlKey: true });
        press(" ", { metaKey: true });
        press("-", { altKey: true });
        // Ctrl+F is the browser's find, Ctrl+N a new window and Ctrl+P print
        press("f", { ctrlKey: true });
        press("n", { metaKey: true });
        press("p", { ctrlKey: true });

        for (const handler of Object.values(handlers)) expect(handler).not.toHaveBeenCalled();
    });

    it("ignores other keys", () => {
        const { handlers } = render();

        press("a");
        press("Enter");

        for (const handler of Object.values(handlers)) expect(handler).not.toHaveBeenCalled();
    });

    it("calls the latest handlers, not the ones from the first render", () => {
        const { rerender, handlers: first } = render();
        const latest = makeHandlers();

        rerender({ handlers: latest, track: makeTrack(1) });
        press("m");

        expect(first.onToggleMute).not.toHaveBeenCalled();
        expect(latest.onToggleMute).toHaveBeenCalledTimes(1);
    });

    it("adds one keydown listener, keeps it across renders, and removes it on unmount", () => {
        const add = vi.spyOn(window, "addEventListener");
        const remove = vi.spyOn(window, "removeEventListener");
        const { rerender, unmount } = render();

        rerender({ handlers: makeHandlers(), track: makeTrack(1) });
        const added = add.mock.calls.filter(([type]) => type === "keydown").map(([, listener]) => listener);

        unmount();
        const removed = remove.mock.calls.filter(([type]) => type === "keydown").map(([, listener]) => listener);

        expect(added).toHaveLength(1);
        expect(removed).toEqual(added);
    });
});
