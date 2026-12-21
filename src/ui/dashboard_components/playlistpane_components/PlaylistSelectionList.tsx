import { Fragment, useState } from "react";

import type { TrackObject } from "../../../types/object_types";
import type { PlaylistSelectionProps } from "../../../types/prop_types";

import { coverThemeSwap, formatTime, getDurationSum, moveItem } from "../../../utils/helpers";
import { useDragReorder } from "../../../hooks/useDragReorder";

import usePagination from "../../../hooks/usePagination"; 

import CoverImage from "../../CoverImage";
import ListButton from "./ListButton";
import { useLibrary } from "../../../hooks/LibraryContext";
import PillTitle from "./PillTitle";
import ListFooter from "./ListFooter";

const EMPTY_TRACKS: TrackObject[] = [];

export default function PlaylistSelectionList({list, visible, isSelectedPlaylist, onIsSelectedPlaylist, onSetIsPlaylistSelectionVisible, onDeletePlaylist, onDeletePlaylistEntry, onClearQueue, onSetPlaylist, onHandleRenamePlaylist}: PlaylistSelectionProps) {

    const { onHandleCreatePlaylist } = useLibrary();

    const [playlistId, setPlaylistId] = useState("");

    const { pageItems, start, ...pagination } = usePagination(list, 10);
    
    const selectedPlaylist = list.find((p) => p.id === playlistId)?.tracks ?? EMPTY_TRACKS;
    const selectedPlaylistName = list.find((p) => p.id === playlistId)?.name ?? "";

    const { pageItems: trackPageItems, start: trackStart, ...trackPagination } = usePagination(selectedPlaylist, 10);

    // one for the playlists themselves, one for the tracks of the open playlist
    const { dragProps } = useDragReorder((from, to) => onSetPlaylist(prev => moveItem(prev, from, to)));

    const { dragProps: trackDragProps } = useDragReorder((from, to) =>
        onSetPlaylist(prev =>
            prev.map(p => p.id === playlistId ? { ...p, tracks: moveItem(p.tracks, from, to) } : p)
        )
    );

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
                <ListFooter
                    pagination={pagination}
                    visible={visible}
                    itemCount={list.length}
                    clearMessage="All playlists cleared!"
                    onClear={() => {onSetPlaylist?.([]); list.forEach(p => onClearQueue?.(p.id))}}
                />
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
                    <ListFooter
                        pagination={trackPagination}
                        visible={true}
                        itemCount={selectedPlaylist.length}
                        playAllList={selectedPlaylist}
                        clearMessage="Playlist cleared!"
                        onClear={() => {
                            onSetPlaylist(prev =>
                                prev.map(p => p.id === playlistId ? { ...p, tracks: [] } : p)
                            );
                            onClearQueue?.(playlistId);
                        }}
                    />
                }
                </Fragment>
            ))}
        </>
    )
}
