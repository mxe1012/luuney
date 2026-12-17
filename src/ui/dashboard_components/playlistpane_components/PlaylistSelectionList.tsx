import { Fragment, useState } from "react";

import type { TrackObject } from "../../../utils/types/object_types";
import type { PlaylistSelectionProps } from "../../../utils/types/prop_types";

import { coverThemeSwap, formatTime, getDurationSum, moveItem } from "../../../utils/helpers";
import { useDragReorder } from "../../../hooks/useDragReorder";

import usePagination from "../../../hooks/usePagination"; 

import CoverImage from "../../CoverImage";
import ListButton from "./ListButton";
import PaginationController from "../../PaginationController";
import { useSnackbar } from "../../../hooks/SnackbarContext";
import { useLibrary } from "../../../hooks/LibraryContext";
import PillTitle from "./PillTitle";

const EMPTY_TRACKS: TrackObject[] = [];

export default function PlaylistSelectionList({list, visible, isSelectedPlaylist, onIsSelectedPlaylist, onSetIsPlaylistSelectionVisible, onDeletePlaylist, onDeletePlaylistEntry, onClearQueue, onSetPlaylist, onHandleRenamePlaylist}: PlaylistSelectionProps) {

    const { isShuffle, onHandleFetch, onSetTrackQueue, onSetCurrentTrackIndex, onHandleCreatePlaylist } = useLibrary();

    const [playlistId, setPlaylistId] = useState("");

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start } = usePagination(list, 10);
    
    const selectedPlaylist = list.find((p) => p.id === playlistId)?.tracks ?? EMPTY_TRACKS;
    const selectedPlaylistName = list.find((p) => p.id === playlistId)?.name ?? "";

    const { showSnackbar } = useSnackbar();

    const {
        pageItems: trackPageItems,
        page: trackPage,
        pageCount: trackPageCount,
        hasPrev: trackHasPrev,
        hasNext: trackHasNext,
        next: trackNext,
        prev: trackPrev,
        start: trackStart
    } = usePagination(selectedPlaylist, 10);

    // one for the playlists themselves, one for the tracks of the open playlist
    const { dragProps } = useDragReorder((from, to) => onSetPlaylist(prev => moveItem(prev, from, to)));

    const { dragProps: trackDragProps } = useDragReorder((from, to) =>
        onSetPlaylist(prev =>
            prev.map(p => p.id === playlistId ? { ...p, tracks: moveItem(p.tracks, from, to) } : p)
        )
    );

    function handlePlayAll() {
        // with shuffle on, a random track plays first and the rest are shuffled after it
        const startIndex = isShuffle ? Math.floor(Math.random() * selectedPlaylist.length) : 0;

        onHandleFetch(selectedPlaylist[startIndex].track_id);
        onSetTrackQueue(selectedPlaylist);
        onSetCurrentTrackIndex(startIndex);
    }

    if(!isSelectedPlaylist) {
        return (
            <>
                {visible &&
                    <PillTitle
                        heading="Create Playlist"
                        actionIcon="/assets/audio_player_icons/plus.svg"
                        actionLabel="create playlist"
                        initialValue=""
                        onSubmit={(name) => onHandleCreatePlaylist(name)}
                    />
                }
                <ul className={visible ? "ScrollList Shorter" : "ScrollList Shorter hidden"}>
                    {pageItems.map((playlist, index) => (
                        <li key={playlist.id} className="ScrollListItem" {...dragProps(start + index)}>
                            <div className="ListRow">
                                <button className="CardButton" onClick={() => {
                                    onIsSelectedPlaylist(true)
                                    onSetIsPlaylistSelectionVisible(false);
                                    setPlaylistId(playlist.id);
                                }}>
                                    <div className="ListItem">
                                        <div className="ListCover">
                                            <CoverImage styles={{borderRadius: '10px'}} src={`/assets/covers/${coverThemeSwap()}/placeholder-cover-playlist.svg`} size={64}/>
                                        </div>
                                        <div  className="ListText">
                                            <h4>{playlist.name}</h4>
                                            <h5>({playlist.tracks.length} tracks)</h5>
                                        </div>
                                        <div className="ListMeta">
                                            <h6><time>{formatTime(getDurationSum(playlist))}</time></h6>
                                        </div>
                                    </div>
                                </button>
                                <div className="ListActions">
                                    <button className="ListActionBtn"
                                    onClick={() => {
                                        onSetPlaylist(onDeletePlaylist(playlist));
                                    }}
                                    aria-label="delete playlist">
                                        <img src="/assets/icons/delete.svg" alt="delete" />
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
                <div className="RowBetween">
                    <div>
                        <PaginationController 
                            className="Pagination"
                            page={page} 
                            pageCount={pageCount} 
                            prev={prev} 
                            hasPrev={hasPrev} 
                            next={next} 
                            hasNext={hasNext} 
                            visible={visible}
                        />
                    </div>
                    <div>
                        <button 
                        style={{
                            display: (visible && list.length >= 1) ? "" : "none", 
                        }}
                        className="PillButton" 
                        onClick={() => {showSnackbar("All playlists cleared!"); onSetPlaylist?.([]); list.forEach(p => onClearQueue?.(p.id))}}>
                            Clear
                        </button>
                    </div>
                </div>
            </>
        );
    }
    return (
        <>
            <PillTitle
                heading={selectedPlaylistName}
                actionIcon="/assets/icons/edit.svg"
                actionLabel="rename playlist"
                initialValue={selectedPlaylistName}
                onSubmit={(name) => onHandleRenamePlaylist(playlistId, name)}
            />
            {list.map((playlist) => (
                <Fragment key={playlist.id}>
                {playlist.id === playlistId && playlist.tracks.length === 0 && <h2 className="CreamColor CenterText">{playlist.name} is empty!</h2>}
                <ul  
                    style={{
                        display: playlist.id !== playlistId ? "none" : "",
                        visibility: playlist.id !== playlistId ? "hidden" : "visible"
                    }} 
                    className="ScrollList Shorter">
                    {playlist.id === playlistId && trackPageItems.map((element, index) => (
                        <li key={element.track_id} className="ScrollListItem" {...trackDragProps(trackStart + index)}>
                            <ListButton
                                list={playlist.tracks}
                                track={element}
                                playlist={playlist}
                                index={trackStart + index}
                                hasDeleteButton={true}
                                hasFavoriteButton={true}
                                onDeletePlaylistEntry={onDeletePlaylistEntry}
                            />
                        </li>
                    ))}   
                </ul>
                {playlist.id === playlistId && 
                    <div className="RowBetween">
                        <div>
                            <PaginationController 
                                className="Pagination"
                                page={trackPage} 
                                pageCount={trackPageCount} 
                                prev={trackPrev} 
                                hasPrev={trackHasPrev} 
                                next={trackNext} 
                                hasNext={trackHasNext} 
                                visible={true}
                            />
                        </div>
                        <div className="RowCenter ActionButtonRow">
                            <button 
                                style={{
                                    display: selectedPlaylist.length >= 1 ? "" : "none", 
                                }}
                                className="PillButton Filled" 
                                onClick={handlePlayAll}>
                                Play All
                            </button>
                            <button 
                                style={{
                                    display: selectedPlaylist.length >= 1 ? "" : "none", 
                                }}
                                className="PillButton" 
                                onClick={() => {showSnackbar("Playlist cleared!"); 
                                onSetPlaylist(prev =>
                                    prev.map(p => p.id === playlistId ? { ...p, tracks: [] } : p)
                                );
                                onClearQueue?.(playlistId);
                            }}>
                                Clear
                            </button>
                        </div>
                    </div>
                }
                </Fragment>
            ))}
        </>
    )
}
