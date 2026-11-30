import { createContext, useContext } from "react";

import type { AudioPlayerControlsContextType } from "../utils/context_types";

export const AudioPlayerControlsContext = createContext<AudioPlayerControlsContextType | undefined>(undefined);

export function useAudioPlayerControls() {
    const context = useContext(AudioPlayerControlsContext);
    if (!context) {
        throw new Error("useAudioPlayerControls must be used within a AudioPlayerControlsContext provider");
    }
    return context;
}