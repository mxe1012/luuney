import { useEffect, useEffectEvent } from "react";

import type { TrackObject } from "../utils/types/object_types";
import type { PlayerShortcutHandlers } from "../utils/types/handler_types";

const VOLUME_SHORTCUT_STEP = 0.05;

export function usePlayerShortcuts(handlers: PlayerShortcutHandlers, track: TrackObject) {

    // an effect event always calls the latest handlers, so the listener is only added once
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        const target = event.target as HTMLElement;
        // letters typed into a text field, such as the search box, are not shortcuts; the sliders are range inputs, so they still allow them
        const isTyping = target.isContentEditable || target.tagName === "TEXTAREA" || target.tagName === "SELECT"
            || (target instanceof HTMLInputElement && target.type !== "range");

        // browser shortcuts such as Ctrl+M are left alone
        if (isTyping || event.ctrlKey || event.metaKey || event.altKey) return;

        if (event.key === " ") {
            // stops the page from scrolling, and a focused button from also being clicked, which would undo the toggle
            event.preventDefault();
            // holding the key down does not toggle repeatedly
            if (!event.repeat) handlers.onTogglePlay();
        }

        if (event.key.toLowerCase() === "m" && !event.repeat) handlers.onToggleMute();

        // "=" is the unshifted "+" key, so the volume can be raised without holding Shift
        if (event.key === "+" || event.key === "=") handlers.onChangeVolume(VOLUME_SHORTCUT_STEP);
        if (event.key === "-") handlers.onChangeVolume(-VOLUME_SHORTCUT_STEP);

        if (event.key.toLowerCase() === "p" && !event.repeat) handlers.onSkipPrev();
        if (event.key.toLowerCase() === "n" && !event.repeat) handlers.onSkipNext();

        if (event.key.toLowerCase() === "f" && !event.repeat) handlers.onAddToFavorites(track);

        if (event.key.toLowerCase() === "q" && !event.repeat) handlers.onToggleUpNextVisible((visible) => !visible);

        if (["1","2","3","4","5"].includes(event.key) && !event.repeat) handlers.onQueueShortcut(Number(event.key));

        if (event.key === "?" || event.key === "/") {
            event.preventDefault();

            if (!event.repeat) handlers.onToggleShortcutOverlay((visible) => !visible);
        }
        
        if (event.key.toLowerCase() === "r" && !event.repeat) handlers.onCycleRepeatMode();

        if (event.key.toLowerCase() === "s" && !event.repeat) handlers.onToggleShuffle();

        if (event.key.toLowerCase() === "e" && !event.repeat) handlers.onToggleEqualizer((visible) => !visible);
        
        // a focused slider already moves itself with the arrow keys, so seeking as well would do both
        const isSlider = target instanceof HTMLInputElement && target.type === "range";
        if (isSlider) return;

        // seeking keeps going while an arrow key is held down
        if (event.key === "ArrowLeft") handlers.onRewind();
        if (event.key === "ArrowRight") handlers.onFastForward();
    });

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => onKeyDown(event);

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);
}
