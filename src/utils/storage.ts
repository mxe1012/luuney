export const STORAGE_KEYS = {
    currentTrack: "current_track",
    currentTrackIndex: "current_track_index",
    currentTrackTime: "current_track_time",
    trackQueue: "track_queue",
    shuffleTrackQueue: "shuffle_track_queue",
    queueSource: "queue_source",
    isShuffle: "is_shuffle",
    recentTracks: "recent_tracks",
    favoriteTracks: "favorite_tracks",
    userPlaylists: "user_playlists",
    repeatMode: "repeat_mode",
    userVolume: "user_volume",
    userTheme: "user_theme",
    equalizerGains: "equalizer_gains",
} as const;

function getQueueSource(): string | null {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.queueSource) ?? "null");
    }
    catch {
        return null;
    }
}

// removes only Luuney's own keys, so anything else saved for this site is left alone
export function clearAllData() {
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
}

export function clearQueue() {
    localStorage.removeItem(STORAGE_KEYS.trackQueue);
    localStorage.removeItem(STORAGE_KEYS.shuffleTrackQueue);
    localStorage.removeItem(STORAGE_KEYS.queueSource);
}

export function clearCurrentTrack() {
    localStorage.removeItem(STORAGE_KEYS.currentTrack);
    localStorage.removeItem(STORAGE_KEYS.currentTrackIndex);
    localStorage.removeItem(STORAGE_KEYS.currentTrackTime);
}

// a queue started from a cleared list is cleared with it, like the list's own clear button does
export function clearRecents() {
    localStorage.removeItem(STORAGE_KEYS.recentTracks);
    if (getQueueSource() === "recents") clearQueue();
}

export function clearFavorites() {
    localStorage.removeItem(STORAGE_KEYS.favoriteTracks);
    if (getQueueSource() === "favorites") clearQueue();
}

export function clearPlaylists() {
    localStorage.removeItem(STORAGE_KEYS.userPlaylists);
    // any source other than recents or favorites is a playlist id
    const source = getQueueSource();
    if (source !== null && source !== "recents" && source !== "favorites") clearQueue();
}

// each of Luuney's keys is saved as the string localStorage holds, so an import puts back exactly what was exported
export function exportData(): string {
    const data: Record<string, string> = {};
    Object.values(STORAGE_KEYS).forEach(key => {
        const value = localStorage.getItem(key);
        if (value !== null) data[key] = value;
    });
    return JSON.stringify(data, null, 2);
}

// throws when the text isn't an object of strings holding at least one of Luuney's keys, the shape exportData produces
export function parseImport(text: string): Record<string, string> {
    const data = JSON.parse(text);
    const isValid = typeof data === "object" && data !== null && !Array.isArray(data)
        && Object.values(data).every(value => typeof value === "string")
        && Object.values(STORAGE_KEYS).some(key => key in data);

    if (!isValid) throw new Error("Not a Luuney export");
    return data;
}

// replaces Luuney's saved data with the file's, ignoring any keys that aren't Luuney's
export function importData(data: Record<string, string>) {
    clearAllData();
    Object.values(STORAGE_KEYS).forEach(key => {
        if (key in data) localStorage.setItem(key, data[key]);
    });
}
