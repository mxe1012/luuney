import type { Playlist, TrackObject } from "../types/object_types";
import { EQ_BANDS } from "./audioGraph";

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

// only the fields the app can't do without are checked, since tracks saved by older versions have no duration
function isTrack(value: unknown): boolean {
    const track = value as Partial<TrackObject> | null;
    return typeof track?.track_id === "number"
        && typeof track.title === "string"
        && typeof track.handle === "string"
        && typeof (track.artwork ?? "") === "string";
}

function isTrackList(value: unknown): boolean {
    return Array.isArray(value) && value.every(isTrack);
}

function isPlaylist(value: unknown): boolean {
    const playlist = value as Partial<Playlist> | null;
    return typeof playlist?.id === "string" && typeof playlist.name === "string" && isTrackList(playlist.tracks);
}

// whether each key's parsed value has the shape the app expects, since a wrong one would crash it on every load
const IMPORT_CHECKS: Record<typeof STORAGE_KEYS[keyof typeof STORAGE_KEYS], (value: unknown) => boolean> = {
    current_track: isTrack,
    current_track_index: Number.isInteger,
    current_track_time: Number.isFinite,
    track_queue: isTrackList,
    shuffle_track_queue: isTrackList,
    queue_source: (value) => value === null || typeof value === "string",
    is_shuffle: (value) => typeof value === "boolean",
    recent_tracks: isTrackList,
    favorite_tracks: isTrackList,
    user_playlists: (value) => Array.isArray(value) && value.every(isPlaylist),
    repeat_mode: (value) => typeof value === "string",
    user_volume: (value) => typeof value === "number" && value >= 0 && value <= 1,
    user_theme: (value) => typeof value === "string",
    equalizer_gains: (value) => Array.isArray(value) && value.length === EQ_BANDS.length && value.every(Number.isFinite),
};

// throws when the text isn't an object of strings holding at least one of Luuney's keys, the shape exportData produces,
// or when one of those keys holds a value the app can't use
export function parseImport(text: string): Record<string, string> {
    const data = JSON.parse(text);
    const isValid = typeof data === "object" && data !== null && !Array.isArray(data)
        && Object.values(data).every(value => typeof value === "string")
        && Object.values(STORAGE_KEYS).some(key => key in data)
        && Object.values(STORAGE_KEYS).every(key => !(key in data) || IMPORT_CHECKS[key](JSON.parse(data[key])));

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
