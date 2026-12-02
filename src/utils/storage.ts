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
} as const;

function getQueueSource(): string | null {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.queueSource) ?? "null");
    }
    catch {
        return null;
    }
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

// every key is saved as the string localStorage holds, so an import puts back exactly what was exported
export function exportData(): string {
    const data = Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)]));
    return JSON.stringify(data, null, 2);
}

// throws when the text isn't an object of strings, the shape exportData produces
export function parseImport(text: string): Record<string, string> {
    const data = JSON.parse(text);
    const isValid = typeof data === "object" && data !== null && !Array.isArray(data)
        && Object.values(data).every(value => typeof value === "string");

    if (!isValid) throw new Error("Not a Luuney export");
    return data;
}

export function importData(data: Record<string, string>) {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
}
