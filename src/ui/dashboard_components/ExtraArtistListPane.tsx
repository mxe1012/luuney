import usePagination from "../../hooks/usePagination";
import { coverThemeSwap } from "../../utils/helpers";
import type { ExtraArtistListPaneProps } from "../../utils/types/prop_types";
import { useSearchPane } from "../../hooks/SearchContext";
import CoverImage from "../CoverImage";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";

export default function ExtraArtistListPane({list, heading, isLoaded}: ExtraArtistListPaneProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev } = usePagination(list, 10);

    const { onHandlePlayArtist } = useSearchPane();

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
                                    <button className="CardButton ExtraListPaneButton" 
                                        onClick={() => onHandlePlayArtist(element)}>
                                        <div className="ExtraItem">
                                            <div className="RowCenter ListCover"> 
                                                <CoverImage 
                                                styles={{borderRadius: '100%'}} 
                                                src={element.profile_picture} 
                                                placeholderSrc={`/assets/covers/${coverThemeSwap()}/placeholder-cover-person.svg`}  
                                                size={128}/>
                                            </div>
                                            <div className="ListText">
                                                <h4>{element.name}</h4>
                                                <div className="RowBetween">
                                                    <h5>{element.handle}</h5>
                                                    <h6 className="NoMargin"> 
                                                        {element.track_count + " "} 
                                                        {element.track_count === 1 ? "track" : "tracks"}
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
