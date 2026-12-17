import type { PlaylistPaneControllerProps } from "../../../utils/types/prop_types";

export default function PlaylistPaneController({isRecentsVisible, isFavoritesVisible, isPlaylistSelectionVisible, isSelectedPlaylist, onSetIsRecentsVisible, onSetIsFavoritesVisible, onSetIsPlaylistSelectionVisible, onSetIsSelectedPlaylist}: PlaylistPaneControllerProps) {

    return (
        <>
            <div className="Controller PlaylistPane">
                <button className={isRecentsVisible ? "PillButton is-selected" : "PillButton"} 
                onClick={() => {
                    onSetIsRecentsVisible(true);
                    onSetIsFavoritesVisible(false);
                    onSetIsPlaylistSelectionVisible(false);
                    onSetIsSelectedPlaylist(false);
                }}>
                    Recents
                </button>
                <button className={isFavoritesVisible ? "PillButton is-selected" : "PillButton"}  
                onClick={() => {
                    onSetIsRecentsVisible(false);
                    onSetIsFavoritesVisible(true);
                    onSetIsPlaylistSelectionVisible(false);
                    onSetIsSelectedPlaylist(false);
                }}>
                    Favorites
                </button>
                <button className={isPlaylistSelectionVisible ? "PillButton is-selected" : "PillButton"} 
                onClick={() => {
                    onSetIsRecentsVisible(false);
                    onSetIsFavoritesVisible(false);
                    onSetIsPlaylistSelectionVisible(true);
                    onSetIsSelectedPlaylist(false);
                }} 
                >
                    {!isSelectedPlaylist ? "Playlists" : "< Back"}</button>
            </div>
        </>
    )
}
