import AudioPlayer from "./dashboard_components/AudioPlayer";

import type { Playlist, TrackObject } from "../types/object_types";
import type { LibraryContextType } from "../types/context_types";

import { LibraryContext } from "../hooks/LibraryContext";

import SearchListPane from "./dashboard_components/SearchListPane";

import PlaylistPane from "./dashboard_components/PlaylistPane";

import { useQueue } from "../hooks/useQueue";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { useLibraryState } from "../hooks/useLibraryState";
import SearchProvider from "../hooks/SearchContext";
import TrendingSection from "./dashboard_components/TrendingSection";
import TopArtistsSection from "./dashboard_components/TopArtistsSection";
import LatestSection from "./dashboard_components/LatestSection";

export default function Dashboard() {

    const {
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
    } = useLibraryState();

    const { track, isPlaying, setIsPlaying, loadTrack } = useNowPlaying(addToRecents);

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

    // the queue remembers the list it was started from, so the handlers below keep it in step with that list
    function handleSetTrackQueue(list: TrackObject[]) {
        setQueue(list, sourceOf(list));
    }

    // only called for the recents and favorites; playlist tracks are removed through handleDeletePlaylistEntry
    function handleDeleteEntry(list: TrackObject[], entry: TrackObject) {
        const source = sourceOf(list);
        if (source === "recents" || source === "favorites") removeFromSource(source, entry);
        return deleteEntry(list, entry);
    }

    function handleClearList(source: string) {
        if (source === "playlists") playlists.forEach((playlist) => clearQueue(playlist.id));
        else clearQueue(source);
        clearList(source);
    }

    function handleDeletePlaylist(entry: Playlist) {
        clearQueue(entry.id);
        return deletePlaylist(entry);
    }

    function handleDeletePlaylistEntry(playlistId: string, entry: TrackObject) {
        deletePlaylistEntry(playlistId, entry);
        removeFromSource(playlistId, entry);
    }

    const library: LibraryContextType = {
        playlists,
        isShuffle,
        isFavorited,
        onAddToFavorites: toggleFavorite,
        onHandleAddToPlaylist: addToPlaylist,
        onHandleCreatePlaylist: createPlaylist,
        onHandlePlayInQueue: playInQueue,
        onHandleFetch: loadTrack,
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
                        onHandleRenamePlaylist={renamePlaylist}
                        onDeletePlaylist={handleDeletePlaylist}
                        onDeletePlaylistEntry={handleDeletePlaylistEntry}
                        onDeleteEntry={handleDeleteEntry}
                        onClearList={handleClearList}
                    />
                </div>
                <div>
                    <AudioPlayer
                        track={track}
                        tracks={trackQueue}
                        currentTrackIndex={currentTrackIndex}
                        isPlaying={isPlaying}
                        isFavorited={isFavorited(track)}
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
            <TrendingSection />
            <TopArtistsSection />
            <LatestSection />
        </SearchProvider>
        </LibraryContext>
       
    )
}
