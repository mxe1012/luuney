import { useEffect, useRef, useState } from "react";

import { fetchTopArtists, fetchTrackById, fetchTrackFeed } from "../utils/data";

import AudioPlayer from "./dashboard_components/AudioPlayer";

import type { ArtistObject, Playlist, TrackObject } from "../utils/types/object_types";
import type { LibraryContextType } from "../utils/types/context_types";

import { LibraryContext } from "../hooks/LibraryContext";

import SearchListPane from "./dashboard_components/SearchListPane";

import { useSnackbar } from "../hooks/SnackbarContext";

import PlaylistPane from "./dashboard_components/PlaylistPane";

import { useLocalStorage } from "../hooks/useLocalStorage";
import { useQueue } from "../hooks/useQueue";
import ExtraTrackListPane from "./dashboard_components/ExtraTrackListPane";
import { coverThemeSwap, genreFilterTypes, isOnline, isSameEntry, timeFilterTypes, toArtistObjects, toTrackObject, toTrackObjects } from "../utils/helpers";
import { STORAGE_KEYS } from "../utils/storage";
import ExtraArtistListPane from "./dashboard_components/ExtraArtistListPane";
import SearchProvider from "../hooks/SearchContext";
import useFilter from "../hooks/useFilter";

const MAX_LENGTH = 50;

export default function Dashboard() {

    const [track, setTrack] = useLocalStorage<TrackObject>(STORAGE_KEYS.currentTrack, {
        track_id: -1,
        artwork: `/assets/covers/${coverThemeSwap()}/placeholder-cover-track.svg`,
        title: "Title",
        handle: "Artist",
        url: "",
        duration: 0
    });

    const [isPlaying, setIsPlaying] = useState(false);

    const [recents, setRecents] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.recentTracks, [], { sync: true });

    const [favorites, setFavorites] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.favoriteTracks, [], { sync: true })

    const [playlists, setPlaylists] = useLocalStorage<Playlist[]>(STORAGE_KEYS.userPlaylists, [], { sync: true });

    const isCurrentTrackFavorited = favorites.some((element) => isSameEntry(element, track));

    const isListTrackInFavorites = (entry: TrackObject) => {
        return favorites.some((element) => isSameEntry(element, entry));
    }

    const [trending, setTrending] = useState<TrackObject[]>([]);
    const [latest, setLatest] = useState<TrackObject[]>([]);

    const [topArtists, setTopArtists] = useState<ArtistObject[]>([]);

    const [isLoadedTrending, setIsLoadedTrending] = useState(false);
    const [isLoadedLatest, setIsLoadedLatest] = useState(false);

    const [isLoadedTopArtists, setIsLoadedTopArtists] = useState(false);

    const {
        trackQueue,
        setTrackQueue,
        shuffleTrackQueue,
        setShuffleTrackQueue,
        currentTrackIndex,
        setCurrentTrackIndex,
        isShuffle,
        setIsShuffle,
        setQueue,
        removeFromQueue,
        removeFromSource,
        playInQueue,
        moveInUpNext,
        clearQueue,
    } = useQueue(track);

    const timeFiltersTrending = useFilter(timeFilterTypes);
    const genreFiltersTrending = useFilter(genreFilterTypes);

    const genreFiltersLatest = useFilter(genreFilterTypes);

    const latestTrackRequestId = useRef(0);

    const { showSnackbar, hideSnackbar } = useSnackbar();

    async function handleFetch(id: number) {

        showSnackbar("Loading track...", undefined, true);

        latestTrackRequestId.current++;

        const trackRequestId = latestTrackRequestId.current;

        try {
            const result = await fetchTrackById(id);

            const newTrack = toTrackObject(result.data);

            if (latestTrackRequestId.current !== trackRequestId) return;

            setTrack(newTrack);
            showSnackbar("Now playing:\n" + newTrack.title + "\n" + newTrack.handle);
            handleAddToRecents(newTrack);

        }
        catch(e) {
            if (latestTrackRequestId.current !== trackRequestId) return;
            showSnackbar("Error loading track!", 12000)
            console.error(e);
        }
        
    }

    async function handleGetTrending(timeFilter: string, genreFilter: string) {

        setIsLoadedTrending(false);

        try {
            const result = await fetchTrackFeed("trending", genreFilter, timeFilter);

            setTrending(toTrackObjects(result.data));
        }
        catch(e) {
            showSnackbar("Failed to fetch trending tracks.");
            console.error("Failed to fetch trending tracks:", e);
        }

        // set even on failure, so the skeleton never hides the time and genre filter
        setIsLoadedTrending(true);
    }

    async function handleGetLatest(genreFilter: string) {

        setIsLoadedLatest(false);

        try {
            const result = await fetchTrackFeed("latest", genreFilter);

            setLatest(toTrackObjects(result.data));
        }
        catch(e) {
            showSnackbar("Failed to fetch latest tracks.");
            console.error("Failed to fetch latest tracks:", e);
        }

        // set even on failure, so the skeleton never hides the genre filter
        setIsLoadedLatest(true);
    }

    async function handleGetTopArtists() {

        try {
            const result = await fetchTopArtists();

            const newList: ArtistObject[] = toArtistObjects(result.data);

            setTopArtists(newList);
            setIsLoadedTopArtists(true);
        }
        catch(e) {
            showSnackbar("Error loading top artists!", 8000)
            console.error(e);
        }

    }

    function handleAddToRecents(entry: TrackObject) {
       setRecents(prev => [
            entry,
            ...prev.filter(element => element.track_id !== entry.track_id),
        ].slice(0, MAX_LENGTH));
    }

    function handleAddToFavorites(entry: TrackObject) {
        if(entry.track_id === -1) { //placeholder track case
            showSnackbar("No track loaded!\nLoad a track to add it to your favorites!");
            return;
        }

        const isInList = favorites.some((element) => isSameEntry(element, entry));

        if(isInList) {
            setFavorites(prev => prev.filter((element) => element.track_id !== entry.track_id))
            showSnackbar("Removed track from favorites!") 
        }
        else {
            setFavorites(prev =>
                prev.some((element) => isSameEntry(element, entry))
                    ? prev
                    : [...prev, entry]
            )
            showSnackbar("Added track to favorites!") 
        }
    }

    function handleCreatePlaylist(name: string, entry?: TrackObject) {
        if(entry?.track_id === -1) { //placeholder track case
            showSnackbar("No track loaded!\nLoad a track to create a playlist with the current track!");
            return;
        }

        const trimmed = name.trim();

        setPlaylists(prev => [
            ...prev,
            {
                id: crypto.randomUUID(),
                name: trimmed,
                tracks: entry ? [entry] : [],
            },
        ]);
        showSnackbar(`Playlist created!\n(${trimmed})`)
    }

    function handleRenamePlaylist(playlistId: string, newName: string) {
        setPlaylists(prev => 
            prev.map(playlist => 
                playlist.id !== playlistId 
                ? playlist
                : { ...playlist, name: newName.trim()}
            )
        )
        showSnackbar("Playlist renamed!")
    }

    function handleAddToPlaylist(playlistId: string, entry: TrackObject) {
        if(entry.track_id === -1) return //placeholder track case

        setPlaylists(prev =>
            prev.map(playlist =>
                playlist.id !== playlistId || playlist.tracks.some(t => t.track_id === entry.track_id)
                    ? playlist
                    : { ...playlist, tracks: [...playlist.tracks, entry] }
                )
            );
    }

    function handleSetTrackQueue(list: TrackObject[]) {
        // lists are passed by reference, so the queue's source can be found from the list itself
        if (list === recents) setQueue(list, "recents");
        else if (list === favorites) setQueue(list, "favorites");
        else setQueue(list, playlists.find((playlist) => playlist.tracks === list)?.id ?? null);
    }

    function handleDeleteEntry(list: TrackObject[], entry: TrackObject) {
        showSnackbar("Removed track from list.");
        if (list === recents) removeFromSource("recents", entry);
        else if (list === favorites) removeFromSource("favorites", entry);
        // returns an updater so the caller's setter filters the latest list, not this render's copy
        return (prev: TrackObject[]) => prev.filter((element) => element.track_id !== entry.track_id);
    }

    function handleDeletePlaylist(entry: Playlist) {
        clearQueue(entry.id);
        showSnackbar("Removed playlist.")
        // returns an updater so the caller's setter filters the latest playlists, not this render's copy
        return (prev: Playlist[]) => prev.filter((element) => element.id !== entry.id);
    }

    function handleDeletePlaylistEntry(playlistId: string, entry: TrackObject) {
    setPlaylists(prev =>
        prev.map(playlist =>
            playlist.id === playlistId
                ? {
                    ...playlist,
                    tracks: playlist.tracks.filter(t => t.track_id !== entry.track_id),
                  }
                : playlist
            )
        );
        removeFromSource(playlistId, entry);
        showSnackbar("Removed track from playlist.")
    }

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleGetTopArtists();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleGetLatest(genreFiltersLatest.filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [genreFiltersLatest.filter])

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        handleGetTrending(timeFiltersTrending.filter, genreFiltersTrending.filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeFiltersTrending.filter, genreFiltersTrending.filter])

    useEffect(() => {
        const notify = () => {
            showSnackbar("You are offline!\nConnect to a network.", undefined, true);
        }

        const backOnline = () => {
            hideSnackbar();
        }

        if (!isOnline()) notify(); else backOnline();

        window.addEventListener("offline", notify);
        window.addEventListener("online", backOnline)
        return () => {
            window.removeEventListener("offline", notify);
            window.removeEventListener("online", backOnline)
        }
    }, [showSnackbar, hideSnackbar]);

    const library: LibraryContextType = {
        playlists,
        isShuffle,
        isFavorited: isListTrackInFavorites,
        onAddToFavorites: handleAddToFavorites,
        onHandleAddToPlaylist: handleAddToPlaylist,
        onHandleCreatePlaylist: handleCreatePlaylist,
        onHandlePlayInQueue: playInQueue,
        onHandleFetch: handleFetch,
        onIsPlaying: setIsPlaying,
        onSetTrackQueue: handleSetTrackQueue,
        onSetCurrentTrackIndex: setCurrentTrackIndex,
    };

    return (
        <LibraryContext value={library}>
        <SearchProvider>
            <div className="MusicDashboard">
                <div>
                    <PlaylistPane
                        recents={recents}
                        favorites={favorites}
                        playlist={playlists}
                        onRecentsList={setRecents}
                        onFavoritesList={setFavorites}
                        onSetPlaylist={setPlaylists}
                        onHandleRenamePlaylist={handleRenamePlaylist}
                        onDeletePlaylist={handleDeletePlaylist}
                        onDeletePlaylistEntry={handleDeletePlaylistEntry}
                        onDeleteEntry={handleDeleteEntry}
                        onClearQueue={clearQueue}
                    />
                </div>
                <div>
                    <AudioPlayer
                        track={track}
                        tracks={trackQueue}
                        currentTrackIndex={currentTrackIndex}
                        isPlaying={isPlaying}
                        isFavorited={isCurrentTrackFavorited}
                        isShuffle={isShuffle}
                        shuffleTrackQueue={shuffleTrackQueue}
                        onSetIsShuffle={setIsShuffle}
                        onSetShuffleTrackQueue={setShuffleTrackQueue}
                        onSetTrackQueue={setTrackQueue}
                        onRemoveFromQueue={removeFromQueue}
                        onMoveInUpNext={moveInUpNext}
                        onClearQueue={clearQueue}
                    />
                </div>
                <div>
                    <SearchListPane />
                </div>
            </div>
            <ExtraTrackListPane
                isLoaded={isLoadedTrending}
                list={trending}
                heading="Trending Tracks"
                isFilterableByTime={true}
                isFilterableByGenre={true}
                timeFilter={timeFiltersTrending.filter}
                genreFilter={genreFiltersTrending.filter}
                timeFilterType={timeFiltersTrending.options}
                genreFilterType={genreFiltersTrending.options}
                onHandleTimeFilterType={timeFiltersTrending.handleFilter}
                onHandleGenreFilterType={genreFiltersTrending.handleFilter}
            />
            <ExtraArtistListPane 
                isLoaded={isLoadedTopArtists}
                list={topArtists}
                heading="Top Artists"
            />
            <ExtraTrackListPane
                isLoaded={isLoadedLatest}
                list={latest}
                heading="Latest Tracks"
                isFilterableByTime={false}
                isFilterableByGenre={true}
                genreFilter={genreFiltersLatest.filter}
                genreFilterType={genreFiltersLatest.options}
                onHandleGenreFilterType={genreFiltersLatest.handleFilter}
            />
        </SearchProvider>
        </LibraryContext>
       
    )
}
