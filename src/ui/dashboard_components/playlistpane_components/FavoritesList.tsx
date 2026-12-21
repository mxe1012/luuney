import { useDragReorder } from "../../../hooks/useDragReorder";
import { moveItem } from "../../../utils/helpers";
import { useSnackbar } from "../../../hooks/SnackbarContext";
import usePagination from "../../../hooks/usePagination";
import type { MainListProps } from "../../../types/prop_types";

import PaginationController from "../../PaginationController";

import ListButton from "./ListButton";
import PlayAllButton from "./PlayAllButton";

export default function FavoritesList({list, visible, onFavoritesList, onDeleteEntry, onClearQueue}: MainListProps) {
    
    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start} = usePagination(list, 10);

    const { showSnackbar } = useSnackbar();

    const { dragProps } = useDragReorder((from, to) => onFavoritesList?.(prev => moveItem(prev, from, to)));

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
                    <PlayAllButton list={list} visible={visible}/>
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
