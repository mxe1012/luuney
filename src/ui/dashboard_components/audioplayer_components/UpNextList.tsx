import type { UpNextListProps } from "../../../utils/types/prop_types";

import { formatTime } from "../../../utils/helpers";
import usePagination from "../../../hooks/usePagination";
import PaginationController from "../../PaginationController";
import CoverImage from "../../CoverImage";
import { useSnackbar } from "../../../hooks/SnackbarContext";
import { useDragReorder } from "../../../hooks/useDragReorder";

export default function UpNextList({queue, isUpNextVisible, onRemoveFromQueue, onMoveInUpNext, onClearQueue}: UpNextListProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev, start } = usePagination(queue, 5);

    const { showSnackbar } = useSnackbar();

    const { dragProps } = useDragReorder(onMoveInUpNext);

    return (
        <>
            <div className={isUpNextVisible ? "GlassCard NoBg UpNextList" : "GlassCard NoBg UpNextList hidden"}>
                <h3>Queue</h3>
                {queue.length === 0 ? (
                    <p className="UpNextEmpty">Nothing in the queue.</p>
                    ) : (
                    <>
                        <ul className="UpNextItems">
                            {pageItems.map((element, index) => (
                                <li className="UpNextItem" key={element.track_id} {...dragProps(start + index)}>
                                    <div className="ListItem">
                                        <CoverImage styles={{borderRadius: "8px"}} size={36} src={element.artwork}/>
                                        <div className="ColumnCenter ListText">
                                            <h4 className="UpNextTitle Ellipsis NoMargin">{element.title}</h4>
                                            <h5 className="UpNextArtist Ellipsis MutedLavenderColor NoMargin">{element.handle}</h5>
                                        </div>
                                        <div>
                                            <time className="UpNextDuration">{formatTime(element.duration)}</time>
                                        </div>
                                        <div>
                                            <button 
                                            className="ListActionBtn" 
                                            aria-label={`Remove ${element.title} from queue`} 
                                            onClick={() => {
                                                onRemoveFromQueue(element); 
                                                showSnackbar(`Removed from queue:\n${element.title}\n${element.handle}`)}}>
                                                <img src="/assets/icons/delete.svg" alt="" width={16} height={16}/>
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
                                />
                            </div>
                            <div>
                                <button className="PillButton" onClick={() => {showSnackbar("Queue cleared!"); onClearQueue()}}>
                                    Clear
                                </button>
                            </div>
                        </div>
                </>
                )}
            </div>
        </>
    )
}
