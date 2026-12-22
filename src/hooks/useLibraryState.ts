import type { Playlist, TrackObject } from "../types/object_types";

import { isSameEntry } from "../utils/helpers";
import { STORAGE_KEYS } from "../utils/storage";
import { useLocalStorage } from "./useLocalStorage";
import { useSnackbar } from "./SnackbarContext";
import useUndo from "./useUndo";

const MAX_LENGTH = 50;
const UNDO_DURATION = 5000; // long enough to notice the undo button and reach it

// the recents, favorites and playlists, saved and kept in step across tabs, and everything that changes them.
// it leaves the queue alone: whoever uses it updates a queue started from a list when that list changes
export function useLibraryState() {

    const [recents, setRecents] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.recentTracks, [], { sync: true });

    const [favorites, setFavorites] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.favoriteTracks, [], { sync: true })

    const [playlists, setPlaylists] = useLocalStorage<Playlist[]>(STORAGE_KEYS.userPlaylists, [], { sync: true });

    const { showSnackbar } = useSnackbar();

    const storePlaylist = useUndo<Playlist[]>();
    const storeTracks = useUndo<TrackObject[]>();

    function isFavorited(entry: TrackObject) {
        return favorites.some((element) => isSameEntry(element, entry));
    }

    // lists are passed by reference, so the queue's source can be found from the list itself:
    // "recents", "favorites", a playlist id, or null for any other list
    function sourceOf(list: TrackObject[]) {
        if (list === recents) return "recents";
        if (list === favorites) return "favorites";
        return playlists.find((playlist) => playlist.tracks === list)?.id ?? null;
    }

    function addToRecents(entry: TrackObject) {
       setRecents(prev => [
            entry,
            ...prev.filter(element => element.track_id !== entry.track_id),
        ].slice(0, MAX_LENGTH));
    }

    function toggleFavorite(entry: TrackObject) {
        if(entry.track_id === -1) { //placeholder track case
            showSnackbar("No track loaded!\nLoad a track to add it to your favorites!");
            return;
        }

        const isInList = favorites.some((element) => isSameEntry(element, entry));

        if(isInList) {
            storeTracks.storeItem(favorites);
            setFavorites(prev => prev.filter((element) => element.track_id !== entry.track_id))
            showSnackbar("Removed track from favorites!", UNDO_DURATION, { onUndo: () => setFavorites(prev => storeTracks.restoreItem() ?? prev) })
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

    function createPlaylist(name: string, entry?: TrackObject) {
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

    function renamePlaylist(playlistId: string, newName: string) {
        setPlaylists(prev =>
            prev.map(playlist =>
                playlist.id !== playlistId
                ? playlist
                : { ...playlist, name: newName.trim()}
            )
        )
        showSnackbar("Playlist renamed!")
    }

    function addToPlaylist(playlistId: string, entry: TrackObject) {
        if(entry.track_id === -1) return //placeholder track case

        setPlaylists(prev =>
            prev.map(playlist =>
                playlist.id !== playlistId || playlist.tracks.some(t => t.track_id === entry.track_id)
                    ? playlist
                    : { ...playlist, tracks: [...playlist.tracks, entry] }
                )
            );
    }

    // only called for the recents and favorites
    function deleteEntry(list: TrackObject[], entry: TrackObject) {
        const setList = list === recents ? setRecents : setFavorites;

        storeTracks.storeItem(list);
        showSnackbar("Removed track from list.", UNDO_DURATION, { onUndo: () => setList(prev => storeTracks.restoreItem() ?? prev) })
        // returns an updater so the caller's setter filters the latest list, not this render's copy
        return (prev: TrackObject[]) => prev.filter((element) => element.track_id !== entry.track_id);
    }

    function deletePlaylist(entry: Playlist) {
        storePlaylist.storeItem(playlists);
        showSnackbar("Removed playlist.", UNDO_DURATION, { onUndo: () => setPlaylists(prev => storePlaylist.restoreItem() ?? prev) })
        // returns an updater so the caller's setter filters the latest playlists, not this render's copy
        return (prev: Playlist[]) => prev.filter((element) => element.id !== entry.id);
    }

    function deletePlaylistEntry(playlistId: string, entry: TrackObject) {
        
        storePlaylist.storeItem(playlists);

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
        showSnackbar("Removed track from playlist.", UNDO_DURATION, { onUndo: () => setPlaylists(prev => storePlaylist.restoreItem() ?? prev) })
    }

    return {
        recents,
        favorites,
        playlists,
        setRecents,
        setFavorites,
        setPlaylists,
        isFavorited,
        sourceOf,
        addToRecents,
        toggleFavorite,
        createPlaylist,
        renamePlaylist,
        addToPlaylist,
        deleteEntry,
        deletePlaylist,
        deletePlaylistEntry,
    };
}
