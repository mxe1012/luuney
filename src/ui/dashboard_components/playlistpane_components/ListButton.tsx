import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

import type { ListButtonProps } from "../../../utils/types/prop_types";
import { useLibrary } from "../../../hooks/LibraryContext";

import { formatTime } from "../../../utils/helpers";

import CoverImage from "../../CoverImage";
import AddToPlaylist from "../../AddToPlaylist";

// roughly the menu's height; below this much room under the button, the menu opens upward instead
const MENU_SPACE = 280;
const MENU_GAP = 10;

export default function ListButton({list, track, playlist, index, onListDeleteEntry, onDeleteEntry, onDeletePlaylistEntry, hasDeleteButton, hasFavoriteButton}: ListButtonProps) {

    const { onHandleFetch, onIsPlaying, onAddToFavorites, isFavorited, onSetTrackQueue, onSetCurrentTrackIndex, onHandlePlayInQueue } = useLibrary();

    // the actions menu, or the separate menu for picking a playlist that "Add to Playlist" opens in its place
    const [openMenu, setOpenMenu] = useState<"actions" | "playlists" | null>(null);
    const isMenuOpen = openMenu !== null;
    const [menuPosition, setMenuPosition] = useState<CSSProperties>({});

    const actionButtonRef = useRef<HTMLButtonElement>(null);
    const actionMenuRef = useRef<HTMLDivElement>(null);

    // the menu is placed next to its button when it opens, so it closes rather than drifting away when the list scrolls
    useEffect(() => {
        if (!isMenuOpen) return;

        const handleMouseDown = (e: MouseEvent) => {
            const target = e.target as Node;
            if (!actionMenuRef.current?.contains(target) && !actionButtonRef.current?.contains(target)) setOpenMenu(null);
        };
        // scrolling the menu's own playlist list keeps it open
        const handleScroll = (e: Event) => {
            if (!actionMenuRef.current?.contains(e.target as Node)) setOpenMenu(null);
        };
        const handleResize = () => setOpenMenu(null);

        document.addEventListener("mousedown", handleMouseDown);
        window.addEventListener("scroll", handleScroll, true);
        window.addEventListener("resize", handleResize);
        return () => {
            document.removeEventListener("mousedown", handleMouseDown);
            window.removeEventListener("scroll", handleScroll, true);
            window.removeEventListener("resize", handleResize);
        };
    }, [isMenuOpen]);

    function handleToggleActionMenu() {
        const button = actionButtonRef.current;
        if (!button) return;

        // lines the menu's right edge up with the button, opening upward when there is not enough room below;
        // the page's own width and height leave out its scrollbars, unlike the window's
        const rect = button.getBoundingClientRect();
        const { clientWidth, clientHeight } = document.documentElement;
        const right = clientWidth - rect.right;
        const hasRoomBelow = clientHeight - rect.bottom >= MENU_SPACE;

        setMenuPosition(hasRoomBelow
            ? { top: rect.bottom + MENU_GAP, right }
            : { bottom: clientHeight - rect.top + MENU_GAP, right });
        setOpenMenu(isMenuOpen ? null : "actions");
    }

    // the playlist menu opens where the actions menu was
    function handleOpenPlaylistMenu() {
        setOpenMenu("playlists");
    }

    function handlePlayAlone() {
        onHandleFetch(track.track_id);
        onSetTrackQueue([]);
        onSetCurrentTrackIndex(0);
        setOpenMenu(null);
    }

    function handlePlayNext() {
        onHandlePlayInQueue(track, "next");
        setOpenMenu(null);
    }

    function handlePlayLast() {
        onHandlePlayInQueue(track, "last");
        setOpenMenu(null);
    }

    function handleRemove() {
        if (onDeleteEntry) {
            onListDeleteEntry?.(onDeleteEntry(list, track));
        }
        if (playlist?.id) {
            onDeletePlaylistEntry?.(playlist.id, track)
        }
        setOpenMenu(null);
    }

    return (
        <>
            <div className="ListRow">
                <div className="ListMain">
                    <button className="CardButton" onClick={() => {
                        onHandleFetch(track.track_id);
                        onIsPlaying(false);
                        onSetCurrentTrackIndex(index);
                        onSetTrackQueue(list)
                        }}>
                            <div className="ListItem">
                                <div className="ListCover">
                                    <CoverImage styles={{borderRadius: '10px'}} src={track.artwork} size={64}/>
                                </div>
                                <div className="ListText">
                                    <h4>{track.title}</h4>
                                    <h5>{track.handle}</h5>
                                </div>
                                <div className="ListMeta">
                                    <h6><time>{formatTime(track.duration)}</time></h6>
                                </div>
                            </div>
                    </button>
                </div>
                    <div className="ListActions">
                        {hasFavoriteButton && 
                            <button className="ListActionBtn" aria-label={isFavorited(track) ? "Remove from Favorites" : "Add to Favorites"} 
                                onClick={() => {
                                    onAddToFavorites(track)
                                }}
                                >
                                <img src={isFavorited(track) ? "/assets/favorite_icons/favorited.svg" : "/assets/favorite_icons/not_favorited.svg"} alt="Favorite"/>
                            </button>
                        }
                        <button ref={actionButtonRef} className="ListActionBtn" 
                            aria-label={`More actions for ${track.title}`}
                            aria-expanded={isMenuOpen}
                            onClick={handleToggleActionMenu}>
                            <img src="/assets/icons/ellipsis.svg" alt="" />
                        </button>
                    </div>
            </div>
            {/* rendered outside the list, so the list's scrolling and fade do not clip it */}
            {openMenu === "actions" && createPortal(
                <div ref={actionMenuRef} className="GlassPanel PopupMenu Floating" style={menuPosition}>
                    <button className="PopupMenuItem" onClick={handleOpenPlaylistMenu}>
                        Add to Playlist
                    </button>
                    <button className="PopupMenuItem" onClick={handlePlayNext}>
                        Play Next
                    </button>
                    <button className ="PopupMenuItem" onClick={handlePlayLast}>
                        Play Last
                    </button>
                    <button className="PopupMenuItem" onClick={handlePlayAlone}>
                        Play Alone
                    </button>
                    {hasDeleteButton && 
                        <button className="PopupMenuItem" onClick={handleRemove}>
                            Remove
                        </button>
                    }
                </div>,
                document.body
            )}
            {openMenu === "playlists" && createPortal(
                <div ref={actionMenuRef} className="GlassPanel PopupMenu Floating" style={menuPosition}>
                    <AddToPlaylist
                        track={track}
                    />
                </div>,
                document.body
            )}
        </>
    )
}
