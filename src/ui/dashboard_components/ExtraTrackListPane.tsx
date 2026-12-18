import usePagination from "../../hooks/usePagination";
import type { ExtraTrackListPaneProps } from "../../types/prop_types";
import { ExtraListContainer } from "../Containers";
import FilterSelect from "../FilterSelect";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";
import TrackFeedButton from "./extralistpane_components/TrackFeedButton";

export default function ExtraTrackListPane({list, heading, isLoaded, isFilterableByTime, isFilterableByGenre, timeFilter, genreFilter, timeFilterType, genreFilterType, onHandleTimeFilterType, onHandleGenreFilterType}: ExtraTrackListPaneProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, start, next, prev } = usePagination(list, 10);

    return (
        <>  
            <SkeletonExtraListPane isLoaded={isLoaded}>
                <ExtraListContainer>
                    <div className="RowBetween">
                        <div>
                            <div className="RowStart SmallGap">
                                <div>
                                    <h1 className="CreamColor">{heading}</h1>
                                </div>
                                <div className="ColumnCenter">
                                    <div className="RowCenter SmallGap">
                                        {isFilterableByGenre &&
                                            <FilterSelect value={genreFilter} options={genreFilterType ?? []} label="Genre filter" onChange={onHandleGenreFilterType}/>
                                        }
                                        {isFilterableByTime &&
                                            <FilterSelect value={timeFilter} options={timeFilterType ?? []} label="Time filter" onChange={onHandleTimeFilterType}/>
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
                                <TrackFeedButton track={element} list={list} index={index + start}/>
                            </li>
                        ))}
                    </ul>
                </ExtraListContainer>
            </SkeletonExtraListPane>
        </>
    )
}
