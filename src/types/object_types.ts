import type { ChangeEvent } from "react";

export interface TrackObject {
    track_id: number;
    artwork: string;
    title: string;
    handle: string;
    url: string;
    duration: number;
}

export interface ArtistObject {
    user_id: number;
    profile_picture: string;
    name: string;
    handle: string;
    track_count: number;
}

export interface Playlist {
    id: string;
    name: string;
    tracks: TrackObject[];
}

// The fields of an Audius API track that Luuney reads.
export interface ApiTrack {
    track_id: number;
    title: string;
    duration: number;
    artwork?: { "480x480"?: string } | null;
    user: { handle: string };
    stream: { url: string };
}

// The fields of an Audius API artist that Luuney reads.
export interface ApiArtist { 
    user_id: number;
    profile_picture: { "480x480"?: string } | null;
    name: string;
    handle: string;
    track_count: number;
}

export interface FilterOption {
    value: string;
    label: string;
}
// what useFilter gives back for one dropdown
export interface FilterState {
    options: FilterOption[];
    filter: string;
    handleFilter: (e: ChangeEvent<HTMLSelectElement>) => void;
}

export interface FeedResult<T> {
    key: string;
    list: T[];
    hasFailed: boolean;
}

export interface FeedOptions {
    errorMessage: string;
    errorDuration?: number;
}