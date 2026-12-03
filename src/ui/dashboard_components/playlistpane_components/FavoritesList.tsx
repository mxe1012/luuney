import { useLibrary } from "../../../hooks/LibraryContext";
import { useSnackbar } from "../../../hooks/SnackbarContext";
import usePagination from "../../../hooks/usePagination";
import type { MainListProps } from "../../../utils/types";
import { MiniIcon } from "../../Containers";

import PaginationController from "../../PaginationController";

import ListButton from "./ListButton";

export default function FavoritesList({list, visible, onFavoritesList, onDeleteEntry, onClearQueue}: MainListProps) {
    
    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start} = usePagination(list, 10);

    const { onHandleFetch, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { showSnackbar } = useSnackbar();

    return (
        <>
            <button className={visible ? "ListActionBtn" : "ListActionBtn hidden"} aria-label="Play all"
                onClick={() => {
                    onHandleFetch(list[0].track_id);
                    onSetTrackQueue(list);
                    onSetCurrentTrackIndex(0);
                }}>
                <MiniIcon src="/assets/play-filled.svg" />
            </button>
            <ul className={visible ? "ScrollList Shorter" : "ScrollList Shorter hidden"}>
                {pageItems.map((element, index) => (
                    <li className="ScrollListItem" key={element.track_id}>
                        <ListButton 
                            list={list}
                            track={element}
                            index={start + index}
                            onListDeleteEntry={onFavoritesList}
                            onDeleteEntry={onDeleteEntry}
                            hasDeleteButton={true}
                            hasFavoriteButton={false}
                        />        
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
                    onClick={() => {showSnackbar("Favorites cleared!"); onFavoritesList?.([]); onClearQueue?.("favorites")}}>
                        Clear
                    </button>
                </div>
            </div>
        </>
    )
}
