import usePagination from "../../hooks/usePagination";
import { formatTime } from "../../utils/helpers";
import type { ExtraTrackListPaneProps } from "../../utils/types/prop_types";
import { useLibrary } from "../../hooks/LibraryContext";
import CoverImage from "../CoverImage";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";

export default function ExtraTrackListPane({list, heading, isLoaded, isFilterableByTime, isFilterableByGenre, timeFilter, genreFilter, timeFilterType, genreFilterType, onHandleTimeFilterType, onHandleGenreFilterType}: ExtraTrackListPaneProps) {

    const { onHandleFetch, onIsPlaying, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { pageItems, page, pageCount, hasPrev, hasNext, start, next, prev } = usePagination(list, 10);

    return (
        <>  
            <SkeletonExtraListPane isLoaded={isLoaded}>
                <div className="RowCenter">
                    <div className="GlassCard ExtraListPane">
                        <div className="RowBetween">
                            <div>
                                <div className="RowStart SmallGap">
                                    <div>
                                        <h1 className="CreamColor">{heading}</h1>
                                    </div>
                                    <div className="ColumnCenter">
                                        <div className="RowCenter SmallGap">
                                            {isFilterableByGenre &&
                                                <select value={genreFilter} className="PillButton" onChange={onHandleGenreFilterType} aria-label="Genre filter">
                                                    {genreFilterType?.map((type) => (
                                                        <option key={type.value} value={type.value}>{type.label}</option>
                                                    ))}
                                                </select>
                                            }
                                            {isFilterableByTime && 
                                                <select value={timeFilter} className="PillButton" onChange={onHandleTimeFilterType} aria-label="Time filter">
                                                    {timeFilterType?.map((type) => (
                                                        <option key={type.value} value={type.value}>{type.label}</option>
                                                    ))}
                                                </select>
                                            }
                                        </div>
                                    </div>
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
