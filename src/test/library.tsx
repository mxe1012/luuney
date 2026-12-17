import { vi } from "vitest";
import type { ChildrenProps } from "../utils/types/prop_types";
import type { AudioPlayerControlsContextType, LibraryContextType } from "../utils/types/context_types";
import { LibraryContext } from "../hooks/LibraryContext";
import { AudioPlayerControlsContext } from "../hooks/AudioPlayerControlsContext";
import SnackbarProvider from "../hooks/SnackbarContext";
import SearchProvider from "../hooks/SearchContext";

// Default library values for components that read from LibraryContext.
export function makeLibrary(overrides: Partial<LibraryContextType> = {}): LibraryContextType {
    return {
        playlists: [],
        isShuffle: false,
        isFavorited: () => false,
        onAddToFavorites: vi.fn(),
        onHandleAddToPlaylist: vi.fn(),
        onHandleCreatePlaylist: vi.fn(),
        onHandlePlayInQueue: vi.fn(),
        onHandleFetch: vi.fn().mockResolvedValue(undefined),
        onIsPlaying: vi.fn(),
        onSetTrackQueue: vi.fn(),
        onSetCurrentTrackIndex: vi.fn(),
        ...overrides,
    };
}

// Splits a test's overrides into the library's values and the component's own props,
// so a setup() can keep taking both in one object.
export function splitLibrary<P>(overrides: Partial<P & LibraryContextType>) {
    const keys = Object.keys(makeLibrary());
    const library: Partial<LibraryContextType> = {};
    const props: Partial<P> = {};

    for (const [key, value] of Object.entries(overrides)) {
        if (keys.includes(key)) Object.assign(library, { [key]: value });
        else Object.assign(props, { [key]: value });
    }

    return { library: makeLibrary(library), props };
}

// Wraps a component in the snackbar, the given library and the search state, the way Dashboard does,
// and in the player's control handlers when given, the way AudioPlayer does.
export function withLibrary(library: LibraryContextType, controls?: AudioPlayerControlsContextType) {
    return function LibraryWrapper({ children }: ChildrenProps) {
        return (
            <SnackbarProvider>
                <LibraryContext value={library}>
                    <SearchProvider>
                        {controls ? <AudioPlayerControlsContext value={controls}>{children}</AudioPlayerControlsContext> : children}
                    </SearchProvider>
                </LibraryContext>
            </SnackbarProvider>
        );
    };
}
