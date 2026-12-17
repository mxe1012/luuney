import usePagination from "../../../hooks/usePagination";
import type { TrackSearchListProps } from "../../../utils/types/prop_types";
import PaginationController from "../../PaginationController";
import ListButton from "../playlistpane_components/ListButton";

export default function TrackSearchList({list}: TrackSearchListProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start } = usePagination(list, 10);

    return (
        <>
            <ul className="ScrollList" style={{
                display: list.length === 0 ? "none" : "",
            }}>
                {pageItems.map((element, index) => (
                    <li className="ScrollListItem" key={element.track_id}>
                        <ListButton 
                            list={list}
                            track={element}
                            index={start + index}
                            hasDeleteButton={false}
                            hasFavoriteButton={true}
                        />
                    </li>
                ))}
            </ul>
            <PaginationController 
                className="Pagination"
                page={page} 
                pageCount={pageCount} 
                prev={prev} 
                hasPrev={hasPrev} 
                next={next} 
                hasNext={hasNext}
            />
        </>
    )
}
