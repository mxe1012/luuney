import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from "react";
import type { RepeatMode } from "../utils/helpers";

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

export interface FeedOptions {
    errorMessage: string;
    errorDuration?: number;
}

export interface AudioPlayerControllerParams {
    audioRef: RefObject<HTMLAudioElement | null>;
    track: TrackObject;
    currentTime: number;
    duration: number;
    tracks: TrackObject[];
    shuffleTrackQueue: TrackObject[];
    currentTrackIndex: number;
    repeatMode: RepeatMode;
    isShuffle: boolean;
    isMuted: boolean;
    onHandleFetch: (track: TrackObject) => Promise<void>;
    onSetCurrentTrackIndex: Dispatch<SetStateAction<number>>;
    setCurrentTime: Dispatch<SetStateAction<number>>;
    setRepeatMode: Dispatch<SetStateAction<RepeatMode>>;
    onSetIsShuffle: Dispatch<SetStateAction<boolean>>;
    onSetTrackQueue: Dispatch<SetStateAction<TrackObject[]>>;
    onSetShuffleTrackQueue: Dispatch<SetStateAction<TrackObject[]>>;
}

export interface AudioData {
    audioRef: RefObject<HTMLAudioElement | null>;
    track: TrackObject;
    currentTime: number;
    tracks: TrackObject[];
    shuffleTrackQueue: TrackObject[];
    currentTrackIndex: number;
    repeatMode: RepeatMode;
    isShuffle: boolean;
    onHandleFetch: (track: TrackObject) => Promise<void>;
    onIsPlaying: Dispatch<SetStateAction<boolean>>;
    onSetCurrentTrackIndex: Dispatch<SetStateAction<number>>;
    onSkipNext: () => void;
    checkSleepTimer: (audio: HTMLAudioElement) => void;
    setDuration: Dispatch<SetStateAction<number>>;
    setCurrentTime: Dispatch<SetStateAction<number>>;
    setVolume: Dispatch<SetStateAction<number>>;
    setIsMuted: Dispatch<SetStateAction<boolean>>;
}

export interface SleepTimerParams {
    audioRef: RefObject<HTMLAudioElement | null>;
    onIsPlaying: Dispatch<SetStateAction<boolean>>;
}