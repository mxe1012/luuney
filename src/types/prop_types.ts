import type { ChangeEvent } from "react";
import type React from "react";
import type { ArtistObject, FilterOption, FilterState, Playlist, TrackObject } from "./object_types";
import type { RepeatMode } from "../utils/helpers";

export interface ChildrenProps {
    children: React.ReactNode;
}

export interface AudioPlayerProps {
    track: TrackObject
    tracks: TrackObject[];
    currentTrackIndex: number;
    isPlaying: boolean;
    isFavorited: boolean;
    isShuffle: boolean;
    shuffleTrackQueue: TrackObject[];
    onSetIsShuffle: React.Dispatch<React.SetStateAction<boolean>>;
    onSetShuffleTrackQueue: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onSetTrackQueue: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onRemoveFromQueue: (entry: TrackObject) => void;
    onMoveInUpNext: (from: number, to: number) => void;
    onClearQueue: (source?: string) => void;
}

export interface PlaylistPaneProps {
    recents: TrackObject[];
    favorites: TrackObject[];
    playlist: Playlist[];
    onRecentsList: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onFavoritesList: React.Dispatch<React.SetStateAction<TrackObject[]>>
    onSetPlaylist: React.Dispatch<React.SetStateAction<Playlist[]>>
    onHandleRenamePlaylist: (playlistId: string, newName: string) => void;
    onDeleteEntry: (list: TrackObject[], entry: TrackObject) => (prev: TrackObject[]) => TrackObject[];
    onClearList: (source: string) => void;
    onDeletePlaylist: (entry: Playlist) => (prev: Playlist[]) => Playlist[];
    onDeletePlaylistEntry: (playlistId: string, entry: TrackObject) => void
}

export interface PlaylistPaneControllerProps {
    isRecentsVisible: boolean;
    isFavoritesVisible: boolean;
    isPlaylistSelectionVisible: boolean;
    isSelectedPlaylist: boolean;
    onSetIsRecentsVisible: React.Dispatch<React.SetStateAction<boolean>>;
    onSetIsFavoritesVisible: React.Dispatch<React.SetStateAction<boolean>>;
    onSetIsPlaylistSelectionVisible: React.Dispatch<React.SetStateAction<boolean>>;
    onSetIsSelectedPlaylist: React.Dispatch<React.SetStateAction<boolean>>;
}

export interface MainListProps {
    list: TrackObject[]
    visible: boolean;
    onRecentsList?: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onFavoritesList?: React.Dispatch<React.SetStateAction<TrackObject[]>>
    onDeleteEntry: (list: TrackObject[], entry: TrackObject) => (prev: TrackObject[]) => TrackObject[];
    onClearList: (source: string) => void;
}

export interface PlaylistSelectionProps {
    list: Playlist[]
    visible: boolean;
    isSelectedPlaylist: boolean;
    onIsSelectedPlaylist:  React.Dispatch<React.SetStateAction<boolean>>;
    onSetIsPlaylistSelectionVisible: React.Dispatch<React.SetStateAction<boolean>>;
    onSetPlaylist: React.Dispatch<React.SetStateAction<Playlist[]>>
    onHandleRenamePlaylist: (playlistId: string, newName: string) => void;
    onRecentsList?: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onFavoritesList?: React.Dispatch<React.SetStateAction<TrackObject[]>>
    onDeletePlaylist: (entry: Playlist) => (prev: Playlist[]) => Playlist[];
    onDeletePlaylistEntry: (playlistId: string, entry: TrackObject) => void
    onClearList: (source: string) => void;
}

export interface AudioPlayerButtonProps {
    onClick: React.MouseEventHandler<HTMLButtonElement>;
    size: number;
    toggleAction?: boolean;
    label?: string;
    labelTrue?: string;
    labelFalse?: string;
    src?: string
    srcTrue?: string;
    srcFalse?: string;
    states?: AudioPlayerButtonStateProps[]
    stateIndex?: number;
}

export interface AudioPlayerButtonStateProps {
    label: string;
    src: string;
}

export interface CoverImageProps {
    styles?: React.CSSProperties
    src?: string;
    size: number;
    placeholderSrc?: string;
}

export interface ListButtonProps {
    list: TrackObject[];
    track: TrackObject;
    playlist?: Playlist;
    index: number;
    onListDeleteEntry?: React.Dispatch<React.SetStateAction<TrackObject[]>>;
    onDeleteEntry?: (list: TrackObject[], entry: TrackObject) => (prev: TrackObject[]) => TrackObject[];
    onDeletePlaylistEntry?: (playlistId: string, entry: TrackObject) => void
    hasDeleteButton: boolean;
    hasFavoriteButton: boolean;
}

export interface ExtraTrackListPaneProps {
    list: TrackObject[];
    heading: string;
    isLoaded: boolean;
    isFilterableByTime?: boolean;
    isFilterableByGenre?: boolean;
    timeFilter?: string;
    timeFilterType?: FilterOption[];
    onHandleTimeFilterType?: (e: ChangeEvent<HTMLSelectElement, Element>) => void;
    genreFilter?: string;
    genreFilterType?: FilterOption[];
    onHandleGenreFilterType?: (e: ChangeEvent<HTMLSelectElement, Element>) => void;
}

export interface ExtraArtistListPaneProps {
    list: ArtistObject[];
    heading: string;
    isLoaded: boolean;
}

export interface SkeletonProps {
    children: React.ReactNode;
    isLoaded: boolean;
}

export interface PaginationControllerProps {
    className?: string;
    page: number;
    pageCount: number;
    prev: () => void;
    hasPrev: boolean;
    next: () => void;
    hasNext: boolean;
    visible?: boolean;
}

export interface TrackSearchListProps {
    list: TrackObject[];
}

export interface ArtistSearchListProps {
    list: ArtistObject[]
    onHandleFetchTracksByUserId: (id: number) => Promise<void>;
    onSetArtistList: React.Dispatch<React.SetStateAction<ArtistObject[]>>;
}

export interface SearchControllerProps {
    searchType: string;
    searchTypes: string[];
    searchTrack: string;
    searchArtist: string;
    searchGenreFilters: FilterState;
    searchSortFilters: FilterState;
    onHandleSearchTracks: (e: React.ChangeEvent<HTMLInputElement, Element>) => Promise<void>;
    onHandleSearchArtists: (e: React.ChangeEvent<HTMLInputElement, Element>) => Promise<void>;
    onHandleSearchType: (e: React.ChangeEvent<HTMLSelectElement, Element>) => void;
}

export interface AudioPlayerStateProps {
    track: TrackObject;
    duration: number;
    currentTime: number;
    isPlaying: boolean;
    isFavorited: boolean;
    isShuffle: boolean;
    isScrolled: boolean;
    isMuted: boolean;
    volume: number;
    repeatMode: RepeatMode;
    progressTrack: number;
    progressVolume: number;
    onHandleUpNextVisibility: () => void;
}

export interface ExtraActionsProps {
    isSleepTimerEnabled: boolean;
    sleepEndsAt: number;
    isEqualizerVisible: boolean;
    onHandleShortcutOverlayVisibility: () => void;
    onHandleEqualizerVisibility: () => void;
}

export interface VisualizerProps {
    audioRef: React.RefObject<HTMLAudioElement | null>;
    isPlaying: boolean;
}

export interface EqualizerProps {
    audioRef: React.RefObject<HTMLAudioElement | null>;
    isPlaying: boolean;
}

export interface MiniIconProps {
    src: string;
    alt?: string;
    size?: number;
}

export interface SleepTimerMenuProps {
    isSleepTimerEnabled: boolean;
    sleepEndsAt: number;
}

export interface UpNextListProps {
    queue: TrackObject[]
    isUpNextVisible: boolean;
    onRemoveFromQueue: (entry: TrackObject) => void;
    onMoveInUpNext: (from: number, to: number) => void;
    onClearQueue: (source?: string) => void;
}

export interface ShortcutOverlayProps {
    isShortcutOverlayVisible: boolean;
}

export interface PillTitleProps {
    heading: string;
    actionIcon: string;
    actionLabel: string;
    initialValue: string;
    onSubmit: (name: string) => void;
}

export interface AddToPlaylistProps {
    track: TrackObject;
}

export interface TrackFeedButtonProps {
    track: TrackObject;
    list: TrackObject[];
    index: number;
}

export interface ArtistFeedButtonProps {
    artist: ArtistObject;
}

export interface EmptyListMessageProps {
    listName: string;
    extraMessage: string;
}

export interface PlayAllButtonProps {
    list: TrackObject[];
    visible: boolean;
}

export interface FilterSelectProps {
    value?: string;
    options: FilterOption[];
    label: string;
    className?: string;
    onChange?: (e: ChangeEvent<HTMLSelectElement, Element>) => void;
}

export interface ListFooterProps {
    pagination: Omit<PaginationControllerProps, "className" | "visible">;
    visible: boolean;
    itemCount: number;
    playAllList?: TrackObject[];
    source: string;
    onClearList: (source: string) => void;
}
