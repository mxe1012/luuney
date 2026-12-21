import type { ApiArtist, ApiTrack, ArtistObject, FilterOption, Playlist, TrackObject } from "../types/object_types";

import { STORAGE_KEYS } from "./storage";

// the order the repeat button cycles through
export const REPEAT_MODES = ["off", "one", "all"] as const;
export type RepeatMode = (typeof REPEAT_MODES)[number];

export const timeFilterTypes: FilterOption[] = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "allTime", label: "All-time" },
];

export const genreFilterTypes: FilterOption[] = [
    { value: "", label: "All Genres"},
    { value: "Electronic", label: "Electronic" },
    { value: "Hip-Hop/Rap", label: "Hip-Hop/Rap" },
    { value: "Metal", label: "Metal" },
    { value: "Rock", label: "Rock" },
    { value: "Alternative", label: "Alternative" },
    { value: "Experimental", label: "Experimental" },
    { value: "Pop", label: "Pop" },
    { value: "Soundtrack", label: "Soundtrack" },
    { value: "Ambient", label: "Ambient" },
    { value: "Dubstep", label: "Dubstep" },
    { value: "Folk", label: "Folk" },
    { value: "House", label: "House" },
    { value: "R&B/Soul", label: "R&B/Soul" },
    { value: "Trap", label: "Trap" },
    { value: "Classical", label: "Classical" },
    { value: "Drum & Bass", label: "Drum & Bass" },
    { value: "Latin", label: "Latin" },
];

export const sortTypes: FilterOption[] = [
    { value: "relevant", label: "Relevant" },
    { value: "popular", label: "Popular" },
    { value: "recent", label: "Recent" },
];

export function isSameEntry(a: TrackObject, b: TrackObject): boolean {
    return a.track_id === b.track_id;
}

export function toTrackObject(apiTrack: ApiTrack): TrackObject {
    const { track_id, artwork, title, duration } = apiTrack;

    const { handle } = apiTrack.user;

    const { url } = apiTrack.stream

    if (!apiTrack.stream?.url) throw new Error(`Track ${track_id} has no stream`);

    return {
        track_id,
        artwork: artwork?.["480x480"] ?? `/assets/covers/${coverThemeSwap()}/placeholder-cover-track.svg`,
        title,
        handle,
        url,
        duration,
    };
}

export function toArtistObject(apiArtist: ApiArtist): ArtistObject {

    const { user_id, profile_picture, name, handle, track_count } = apiArtist;

    return {
        user_id,
        profile_picture: profile_picture?.["480x480"] ?? `/assets/covers/${coverThemeSwap()}/placeholder-cover-person.svg`,
        name,
        handle,
        track_count
    }
}

// tracks without a stream URL can't be played, so they are left out
export function toTrackObjects(apiTracks: ApiTrack[]): TrackObject[] {
    return apiTracks
        .filter((apiTrack) => apiTrack.stream?.url)
        .map(toTrackObject);
}

// users without a single track do not count as artists, so they are left out
export function toArtistObjects(apiArtists: ApiArtist[]): ArtistObject[] {
    return apiArtists
        .filter((apiArtist) => apiArtist.track_count >= 1)
        .map(toArtistObject);
}

// the playing track goes first, so the rest of the shuffle follows it
export function shuffleWithPlayingFirst(tracks: TrackObject[], playing: TrackObject | undefined): TrackObject[] {
    const rest = tracks
        .filter((track) => track.track_id !== playing?.track_id)
        .map((value) => ({ value, sort: Math.random() }))
        .sort((a, b) => a.sort - b.sort)
        .map(({ value }) => value);

    return playing ? [playing, ...rest] : rest;
}

// a copy of the list with the item at from moved to to
export function moveItem<T>(list: T[], from: number, to: number): T[] {
    const moved = list.toSpliced(from, 1);
    return moved.toSpliced(to, 0, list[from]);
}

export function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds)) return "0:00";

    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    return hrs === 0 
        ? `${mins}:${secs.toString().padStart(2, "0")}` 
        : `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function getDurationSum(playlist: Playlist): number {

    let durationSum = 0;

    for (let index = 0; index < playlist.tracks.length; index++) {
        durationSum += (playlist.tracks[index].duration)
    }
    return durationSum;
}

export function switchVolumeIcon(volume: number): string {

    if (volume === 0) {
        return "/assets/audio_player_icons/volume-0.svg";
    }
    else if (volume <= .34) {
        return "/assets/audio_player_icons/volume-1.svg";
    }
    else if (volume <= .67) {
        return "/assets/audio_player_icons/volume-2.svg";
    }
    else {
        return "/assets/audio_player_icons/volume-3.svg";
    }

}

// the cover folder for the saved theme; the theme is saved as JSON, e.g. "\"dawn\"", and Dusk is the default
export function coverThemeSwap(): string {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEYS.userTheme) ?? "null") === "dawn" ? "dawn" : "dusk";
    }
    catch {
        return "dusk";
    }
}

// a placeholder cover is saved with the theme it was saved under, so it is pointed at the current theme's covers when shown
export function themedCover(src: string): string {
    return src.replace(/^\/assets\/covers\/(dusk|dawn)\//, `/assets/covers/${coverThemeSwap()}/`);
}

// 1000 -> "1k", so every label fits under its bar
export function formatBand(frequency: number) {
    return frequency >= 1000 ? `${frequency / 1000}k` : `${frequency}`;
}


export function isOnline(): boolean {
    return navigator.onLine;
}
