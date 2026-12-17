import { useState, useRef, useEffect } from "react";

import { fetchQueryable, fetchUserTracksByHandle, fetchUserTracksByID } from "../utils/data";

import type { ApiArtist, ApiTrack, ArtistObject, TrackObject } from "../utils/types/object_types";
import type { SearchContextType } from "../utils/types/context_types";

import { useSnackbar } from "./SnackbarContext";
import { genreFilterTypes, sortTypes, toArtistObjects, toTrackObjects } from "../utils/helpers";
import { useLibrary } from "./LibraryContext";
import useFilter from "./useFilter";

const SEARCH_TYPES = ["tracks", "artists"];
const DEBOUNCE_MS = 600;

// the search pane's state: what is searched for, the results, and whether a search is loading.
// searchRef holds the latest request, so a response for an older one is ignored when it arrives late
export function useSearch(): SearchContextType {

    const searchGenreFilters = useFilter(genreFilterTypes);
    const searchSortFilters = useFilter(sortTypes);

    const [searchType, setSearchType] = useState(SEARCH_TYPES[0]);

    const [trackList, setTrackList] = useState<TrackObject[]>([]);
    const [artistList, setArtistList] = useState<ArtistObject[]>([]);

    const [searchTrack, setSearchTrack] = useState("");
    const [searchArtist, setSearchArtist] = useState("");

    const [isLoaded, setIsLoaded] = useState(true);

    const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const searchRef = useRef<string>("");

    const { onHandleFetch, onIsPlaying, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { showSnackbar } = useSnackbar();

    function handleSearchType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setSearchType(type);

        if(type === SEARCH_TYPES[0]) {
            setArtistList([]);
        }
        else if(type === SEARCH_TYPES[1]) {
            setTrackList([]);
        }
        showSnackbar("Searching by " + type)
    }

    // a search is keyed by its type, query and filters, so a response for an older one is ignored too
    function searchKey(type: string, query: string) {
        return `${type}:${query}|${searchGenreFilters.filter}|${searchSortFilters.filter}`;
    }

    async function handleSearchTracks(e: React.ChangeEvent<HTMLInputElement>) {

        setIsLoaded(false);
        setTrackList([]);
        setArtistList([]);

        const query = e.target.value;
        setSearchTrack(query);

        if(debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        searchRef.current = searchKey(SEARCH_TYPES[0], query);

        if (query.trim().length === 0) {
            setTrackList([]);
            setIsLoaded(true);
            return;
        }

        debounceTimer.current = setTimeout(() => {
            debouncedFetchTracks(query)
        }, DEBOUNCE_MS)
    }

    async function debouncedFetchTracks(query: string) {

        const key = searchKey(SEARCH_TYPES[0], query);

        try {
            const result = await fetchQueryable<ApiTrack>("tracks", query, searchGenreFilters.filter, searchSortFilters.filter);

            if(searchRef.current !== key) {
                setIsLoaded(true);
                return;
            }

            setTrackList(toTrackObjects(result.data));
            setIsLoaded(true);
        }
        catch(e) {
            if(searchRef.current !== key) {
                setIsLoaded(true);
                return;
            }
            setIsLoaded(true);
            showSnackbar("Could not search for tracks.");
            console.error(e);
        }
    }

    async function handleSearchArtists(e: React.ChangeEvent<HTMLInputElement>) {

        setIsLoaded(false);
        setTrackList([]);
        setArtistList([]);

        const query = e.target.value;
        setSearchArtist(query);

        if(debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        searchRef.current = searchKey(SEARCH_TYPES[1], query);

        if (query.trim().length === 0) {
            setArtistList([]);
            setIsLoaded(true);
            return;
        }

        debounceTimer.current = setTimeout(() => {
            debouncedFetchArtists(query)
        }, DEBOUNCE_MS)
    }

    async function handleSearchArtistTracksByHandle(track: TrackObject) {
        if (track.track_id === -1) {
            showSnackbar("No track loaded!\nPlay a track to search for tracks by a specific artist!")
            return;
        }

        // keyed by the artist, so a newer search or artist drops these tracks when they arrive
        const key = `handle:${track.handle}`;
        searchRef.current = key;

        try {
            const result = await fetchUserTracksByHandle(track.handle);
            const tracks = toTrackObjects(result.data);

            if (searchRef.current !== key) return;

            if (tracks.length === 0) {
                showSnackbar(`No playable tracks by\n${track.handle}`);
                return;
            }

            showTracks(tracks);
            showSnackbar(`Showing tracks by ${track.handle}`);
        }
        catch (e) {
            if (searchRef.current !== key) return;

            console.error(e);
            showSnackbar(`Unable to show tracks by ${track.handle}`);
        }
    }

    async function handlePlayArtist(artist: ArtistObject) {

        // keyed by the artist, so a newer search or artist drops these tracks when they arrive
        const key = `artist:${artist.user_id}`;
        searchRef.current = key;

        try {
            const result = await fetchUserTracksByID(artist.user_id);
            const tracks = toTrackObjects(result.data);

            if (searchRef.current !== key) return;

            if (tracks.length === 0) {
                showSnackbar(`No playable tracks by\n${artist.name}`);
                return;
            }

            onHandleFetch(tracks[0].track_id);
            onIsPlaying(false);
            onSetCurrentTrackIndex(0);
            onSetTrackQueue(tracks);
            showTracks(tracks);
        }
        catch (e) {
            if (searchRef.current !== key) return;

            showSnackbar("Could not load tracks by artist.");
            console.error(e);
        }
    }

    async function debouncedFetchArtists(query: string) {

        const key = searchKey(SEARCH_TYPES[1], query);

        try {
            const result = await fetchQueryable<ApiArtist>("users", query, searchGenreFilters.filter, searchSortFilters.filter);

            if(searchRef.current !== key) {
                setIsLoaded(true);
                return;
            }

            const newList: ArtistObject[] = toArtistObjects(result.data);

            setArtistList(newList);
            setIsLoaded(true);
        }
        catch(e) {
            if(searchRef.current !== key) {
                setIsLoaded(true);
                return;
            }
            setIsLoaded(true);
            showSnackbar("Could not search for artists.");
            console.error(e);
        }
    }

    async function handleFetchTracksByUserId(id: number) {

        // keyed by the artist, so typing a new search while their tracks load drops them when they arrive
        const key = `artist:${id}`;
        if(debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        searchRef.current = key;

        setIsLoaded(false);

        try {
            const result = await fetchUserTracksByID(id);

            if(searchRef.current !== key) return;

            setTrackList(toTrackObjects(result.data));
            setIsLoaded(true);
        }
        catch(e) {
            if(searchRef.current !== key) return;

            setIsLoaded(true);
            showSnackbar("Could not search for tracks by user.");
            console.error(e);
        }
    }

    // shows tracks that were loaded elsewhere, e.g. an artist's tracks from Top Artists, as the track results
    function showTracks(tracks: TrackObject[]) {
        if(debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        searchRef.current = "";

        setSearchType(SEARCH_TYPES[0]);
        setSearchTrack("");
        setSearchArtist("");
        setArtistList([]);
        setTrackList(tracks);
        setIsLoaded(true);
    }

    useEffect(() => {
        const query = searchType === SEARCH_TYPES[0] ? searchTrack : searchArtist;
        if (query.trim().length === 0) return;

        if (debounceTimer.current) {
            clearTimeout(debounceTimer.current);
        }

        searchRef.current = searchKey(searchType, query);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setIsLoaded(false);
        setTrackList([]);
        setArtistList([]);

        if (searchType === SEARCH_TYPES[0]) debouncedFetchTracks(query);
        else debouncedFetchArtists(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchGenreFilters.filter, searchSortFilters.filter]);

    return {
        searchType,
        searchTypes: SEARCH_TYPES,
        trackList,
        artistList,
        searchTrack,
        searchArtist,
        isLoaded,
        searchGenreFilters,
        searchSortFilters,
        onHandleSearchType: handleSearchType,
        onHandleSearchTracks: handleSearchTracks,
        onHandleSearchArtists: handleSearchArtists,
        onHandleFetchTracksByUserId: handleFetchTracksByUserId,
        onSetArtistList: setArtistList,
        onHandleSearchArtistTracksByHandle: handleSearchArtistTracksByHandle,
        onHandlePlayArtist: handlePlayArtist,
        onShowTracks: showTracks,
    };
}
