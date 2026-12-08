import usePagination from "../../hooks/usePagination";
import { formatTime } from "../../utils/helpers";
import type { ExtraTrackListPaneProps } from "../../utils/types";
import { useLibrary } from "../../hooks/LibraryContext";
import CoverImage from "../CoverImage";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";

export default function ExtraTrackListPane({list, heading, isLoaded, isFilterable, filter, filterType, onHandleFilterType}: ExtraTrackListPaneProps) {

    const { onHandleFetch, onIsPlaying, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { pageItems, page, pageCount, hasPrev, hasNext, start, next, prev } = usePagination(list, 10);

    return (
        <>  
            <SkeletonExtraListPane isLoaded={isLoaded}>
                <div className="RowCenter">
                    <div className="GlassCard ExtraListPane">
                        <div className="RowBetween">
                            <div>
                                <div className="RowStart">
                                    <h1 className="CreamColor">{heading}</h1>
                                    {isFilterable && 
                                        <select value={filter} className="PillButton" onChange={onHandleFilterType}>
                                            <option value={filterType?.[0]}>Week</option>
                                            <option value={filterType?.[1]}>Month</option>
                                            <option value={filterType?.[2]}>Year</option>
                                            <option value={filterType?.[3]}>All-time</option>
                                        </select>
                                    }
                                </div>
                            </div>
                            <div>
                                <PaginationController
                                    className="PaginationExtraList" 
                                    page={page} 
                                    pageCount={pageCount} 
                                    prev={prev} 
                                    hasPrev={hasPrev} 
                                    next={next} 
                                    hasNext={hasNext} 
                                />
                            </div>
                        </div>
                        <ul className="ExtraListItems">
                            {pageItems.map((element, index) => (
                                <li className="ExtraListItems" key={element.track_id}>
                                    <button className="CardButton ExtraListPaneButton" 
                                        onClick={() => {
                                            onHandleFetch(element.track_id)
                                            onIsPlaying(false)
                                            onSetCurrentTrackIndex(start + index)
                                            onSetTrackQueue([...list]);
                                        }}>
                                        <div className="ExtraItem">
                                            <div className="RowCenter ListCover"> 
                                                <CoverImage styles={{borderRadius: '10px'}} src={element.artwork} size={128}/>
                                            </div>
                                            <div className="ListText">
                                                <h4>{element.title}</h4>
                                                <div className="RowBetween">
                                                    <h5>{element.handle}</h5>
                                                    <h6 className="NoMargin">
                                                        <time>{formatTime(element.duration)}</time>
                                                    </h6>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </SkeletonExtraListPane>
        </>
    )
}
