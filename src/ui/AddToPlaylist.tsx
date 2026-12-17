import { useState } from "react";
import { useSnackbar } from "../hooks/SnackbarContext";
import type { AddToPlaylistProps } from "../utils/types/prop_types";
import { useLibrary } from "../hooks/LibraryContext";

export default function AddToPlaylist({track}: AddToPlaylistProps) {

    const { playlists, onHandleAddToPlaylist, onHandleCreatePlaylist } = useLibrary();

    const [playlistName, setPlaylistName] = useState("");

    const { showSnackbar } = useSnackbar();

    return (
        <>
            <div className="MenuActions">
                <input className="PopupMenuInput" value={playlistName} placeholder="Playlist" 
                    onChange={(e) => {
                        setPlaylistName(e.target.value)
                    }} 
                    onClick={(e) => e.stopPropagation()} 
                />
                <button className="PopupMenuAddItemBtn" 
                    disabled={playlistName.trim().length === 0}
                    onClick={() => { 
                        onHandleCreatePlaylist(playlistName, track);
                        setPlaylistName("");
                    }}>
                        +
                </button>
            </div>
            <div>
                <ul className="PopupMenuList">
                {playlists.map((element) => (
                    <li key={element.id}> 
                        <button className="PopupMenuItem" onClick={() => {
                            onHandleAddToPlaylist(element.id, track);
                            showSnackbar(
                                track.track_id === -1 
                                ? "No track loaded!\nLoad a track to add it to a playlist!" 
                                : "Track added to " + element.name + "!")
                        }}>
                            <p className="NoMargin ListText">{element.name}</p>
                        </button>
                    </li>
                ))}
                </ul>
            </div>
        </>
    )
}
