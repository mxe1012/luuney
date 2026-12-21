import { useDragReorder } from "../../../hooks/useDragReorder";
import { moveItem } from "../../../utils/helpers";
import usePagination from "../../../hooks/usePagination";
import type { MainListProps } from "../../../types/prop_types";

import ListButton from "./ListButton";
import ListFooter from "./ListFooter";

export default function FavoritesList({list, visible, onFavoritesList, onDeleteEntry, onClearQueue}: MainListProps) {
    
    const { pageItems, start, ...pagination } = usePagination(list, 10);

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
            <ListFooter
                pagination={pagination}
                visible={visible}
                itemCount={list.length}
                playAllList={list}
                clearMessage="Favorites cleared!"
                onClear={() => {onFavoritesList?.([]); onClearQueue?.("favorites")}}
            />
        </>
    )
}
