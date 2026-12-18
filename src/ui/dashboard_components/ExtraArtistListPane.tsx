import usePagination from "../../hooks/usePagination";
import type { ExtraArtistListPaneProps } from "../../types/prop_types";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";
import ArtistFeedButton from "./extralistpane_components/ArtistFeedButton";

export default function ExtraArtistListPane({list, heading, isLoaded}: ExtraArtistListPaneProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev } = usePagination(list, 10);

    return (
        <>  
            <SkeletonExtraListPane isLoaded={isLoaded}>
                <div className="RowCenter">
                    <div className="GlassCard ExtraListPane">
                        <div className="RowBetween">
                            <div>
                                <h1 className="CreamColor">{heading}</h1>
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
                            {pageItems.map((element) => (
                                <li className="ExtraListItems" key={element.user_id}>
                                    <ArtistFeedButton artist={element} />  
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </SkeletonExtraListPane>
        </>
    )
}
