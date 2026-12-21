import usePagination from "../../../hooks/usePagination";
import type { MainListProps } from "../../../types/prop_types";

import ListButton from "./ListButton";
import ListFooter from "./ListFooter";

export default function RecentsList({list, visible, onRecentsList, onDeleteEntry, onClearQueue}: MainListProps) {
    
    const { pageItems, start, ...pagination } = usePagination(list, 10);

    return (
        <>
            <ul className={visible ? "ScrollList" : "ScrollList hidden"}>
                {pageItems.map((element, index) => (
                    <li className="ScrollListItem" key={element.track_id}>
                        <ListButton 
                            list={list}
                            track={element}
                            index={start + index}
                            onListDeleteEntry={onRecentsList}
                            onDeleteEntry={onDeleteEntry}
                            hasDeleteButton={true}
                            hasFavoriteButton={true}
                        />
                    </li>
                ))}
            </ul>
            <ListFooter
                pagination={pagination}
                visible={visible}
                itemCount={list.length}
                clearMessage="Recents cleared!"
                onClear={() => {onRecentsList?.([]); onClearQueue?.("recents")}}
            />
        </>
    )
}
