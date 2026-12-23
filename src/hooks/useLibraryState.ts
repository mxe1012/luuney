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

    const undoRecents = useUndo<TrackObject[]>(setRecents);
    const undoFavorites = useUndo<TrackObject[]>(setFavorites);
    const undoPlaylists = useUndo<Playlist[]>(setPlaylists);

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
            undoFavorites.storeItem(favorites);
            setFavorites(prev => prev.filter((element) => element.track_id !== entry.track_id))
            showSnackbar("Removed track from favorites!", { duration: UNDO_DURATION, onUndo: undoFavorites.restoreItem })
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
        const undoList = list === recents ? undoRecents : undoFavorites;

        undoList.storeItem(list);
        showSnackbar("Removed track from list.", { duration: UNDO_DURATION, onUndo: undoList.restoreItem })
        // returns an updater so the caller's setter filters the latest list, not this render's copy
        return (prev: TrackObject[]) => prev.filter((element) => element.track_id !== entry.track_id);
    }

    // source is "recents", "favorites", "playlists" for all of them, or a playlist id for only its tracks
    function clearList(source: string) {
        if (source === "recents") {
            undoRecents.storeItem(recents);
            setRecents([]);
            showSnackbar("Recents cleared!", { duration: UNDO_DURATION, onUndo: undoRecents.restoreItem });
        }
        else if (source === "favorites") {
            undoFavorites.storeItem(favorites);
            setFavorites([]);
            showSnackbar("Favorites cleared!", { duration: UNDO_DURATION, onUndo: undoFavorites.restoreItem });
        }
        else if (source === "playlists") {
            undoPlaylists.storeItem(playlists);
            setPlaylists([]);
            showSnackbar("All playlists cleared!", { duration: UNDO_DURATION, onUndo: undoPlaylists.restoreItem });
        }
        else {
            undoPlaylists.storeItem(playlists);
            setPlaylists(prev => prev.map(playlist => playlist.id === source ? { ...playlist, tracks: [] } : playlist));
            showSnackbar("Playlist cleared!", { duration: UNDO_DURATION, onUndo: undoPlaylists.restoreItem });
        }
    }

    function deletePlaylist(entry: Playlist) {
        undoPlaylists.storeItem(playlists);
        showSnackbar("Removed playlist.", { duration: UNDO_DURATION, onUndo: undoPlaylists.restoreItem })
        // returns an updater so the caller's setter filters the latest playlists, not this render's copy
        return (prev: Playlist[]) => prev.filter((element) => element.id !== entry.id);
    }

    function deletePlaylistEntry(playlistId: string, entry: TrackObject) {
        
        undoPlaylists.storeItem(playlists);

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
        showSnackbar("Removed track from playlist.", { duration: UNDO_DURATION, onUndo: undoPlaylists.restoreItem })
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
        clearList,
        deletePlaylist,
        deletePlaylistEntry,
    };
}
