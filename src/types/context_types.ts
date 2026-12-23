import type React from "react";

import type { ChangeEvent } from "react";
import type { ArtistObject, FilterState, Playlist, TrackObject } from "./object_types";

export interface SnackbarOptions {
    duration?: number;
    isPersist?: boolean;
    onUndo?: () => void;
}

export interface SnackbarContextType {
    showSnackbar: (message: string, options?: SnackbarOptions) => void;
    hideSnackbar: () => void;
}

export interface LibraryContextType {
    playlists: Playlist[];
    isShuffle: boolean;
    isFavorited: (entry: TrackObject) => boolean;
    onAddToFavorites: (entry: TrackObject) => void;
    onHandleAddToPlaylist: (playlistId: string, entry: TrackObject) => void;
    onHandleCreatePlaylist: (name: string, entry?: TrackObject) => void;
    onHandlePlayInQueue: (entry: TrackObject, mode: "next" | "last") => void;
    onHandleFetch: (track: TrackObject) => Promise<void>;
    onIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
    onSetTrackQueue: (list: TrackObject[]) => void;
    onSetCurrentTrackIndex: React.Dispatch<React.SetStateAction<number>>;
}

export interface SearchContextType {
    searchType: string;
    searchTypes: string[];
    trackList: TrackObject[];
    artistList: ArtistObject[];
    searchTrack: string;
    searchArtist: string;
    isLoaded: boolean;
    searchGenreFilters: FilterState;
    searchSortFilters: FilterState;
    onHandleSearchType: (e: ChangeEvent<HTMLSelectElement, Element>) => void;
    onHandleSearchTracks: (e: ChangeEvent<HTMLInputElement, Element>) => Promise<void>;
    onHandleSearchArtists: (e: ChangeEvent<HTMLInputElement, Element>) => Promise<void>;
    onHandleFetchTracksByUserId: (id: number) => Promise<void>;
    onHandleSearchArtistTracksByHandle: (track: TrackObject) => Promise<void>;
    onHandlePlayArtist: (artist: ArtistObject) => Promise<void>;
    onSetArtistList: React.Dispatch<React.SetStateAction<ArtistObject[]>>;
    onShowTracks: (tracks: TrackObject[]) => void;
}

export interface AudioPlayerControlsContextType {
    onHandleSeek: (e: ChangeEvent<HTMLInputElement, Element>) => void;
    onHandleShuffle:  () => void
    onHandleRewind:  () => void
    onHandleSkipNext: () => void;
    onHandleSkipPrev: () => void;
    onHandleTogglePlay: () => Promise<void>
    onHandleFastForward:  () => void
    onHandleToggleMute: () => void;
    onHandleVolumeChange: (e: ChangeEvent<HTMLInputElement, Element>) => void;
    onCycleRepeatMode: () => void;
    onSetSleepTimer: (minutes: number | null) => void;
}