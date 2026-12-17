import type { Dispatch, SetStateAction } from "react";
import type { TrackObject } from "./object_types";

export interface MediaSessionHandlers {
    onTogglePlay: () => void | Promise<void>;
    onSkipNext: () => void;
    onSkipPrev: () => void;
    onRewind: () => void;
    onFastForward: () => void;
    onSeekTo: (time: number) => void;
}

export interface PlayerShortcutHandlers {
    onTogglePlay: () => void | Promise<void>;
    onToggleMute: () => void;
    onChangeVolume: (delta: number) => void;
    onRewind: () => void;
    onFastForward: () => void;
    onSkipNext: () => void;
    onSkipPrev: () => void;
    onAddToFavorites: (entry: TrackObject) => void;
    onToggleUpNextVisible: Dispatch<SetStateAction<boolean>>;
    onToggleShortcutOverlay: Dispatch<SetStateAction<boolean>>;
    onQueueShortcut: (index: number) => void;
    onCycleRepeatMode: () => void;
    onToggleShuffle: () => void;
    onToggleEqualizer: Dispatch<SetStateAction<boolean>>;
}