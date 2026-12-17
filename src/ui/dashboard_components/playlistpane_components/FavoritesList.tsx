import { useLibrary } from "../../../hooks/LibraryContext";
import { useDragReorder } from "../../../hooks/useDragReorder";
import { moveItem } from "../../../utils/helpers";
import { useSnackbar } from "../../../hooks/SnackbarContext";
import usePagination from "../../../hooks/usePagination";
import type { MainListProps } from "../../../utils/types/prop_types";

import PaginationController from "../../PaginationController";

import ListButton from "./ListButton";

export default function FavoritesList({list, visible, onFavoritesList, onDeleteEntry, onClearQueue}: MainListProps) {
    
    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start} = usePagination(list, 10);

    const { isShuffle, onHandleFetch, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { showSnackbar } = useSnackbar();

    const { dragProps } = useDragReorder((from, to) => onFavoritesList?.(prev => moveItem(prev, from, to)));

    function handlePlayAll() {
        // with shuffle on, a random track plays first and the rest are shuffled after it
        const startIndex = isShuffle ? Math.floor(Math.random() * list.length) : 0;

        onHandleFetch(list[startIndex].track_id);
        onSetTrackQueue(list);
        onSetCurrentTrackIndex(startIndex);
    }

    return (
        <>
            <ul className={visible ? "ScrollList" : "ScrollList hidden"}>
                {pageItems.map((element, index) => (
                    <li className="ScrollListItem" key={element.track_id} {...dragProps(start + index)}>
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
                <div className="RowCenter ActionButtonRow">
                    <button 
                    style={{
                        display: (visible && list.length >= 1) ? "" : "none", 
                    }}
                    className="PillButton Filled" 
                    onClick={handlePlayAll}>
                        Play All
                    </button>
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
