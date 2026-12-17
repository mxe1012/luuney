import usePagination from "../../../hooks/usePagination";
import { coverThemeSwap } from "../../../utils/helpers";
import type { ArtistSearchListProps } from "../../../utils/types/prop_types";
import CoverImage from "../../CoverImage";
import PaginationController from "../../PaginationController";

export default function ArtistSearchList({list, onHandleFetchTracksByUserId, onSetArtistList}: ArtistSearchListProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev } = usePagination(list, 10);

    return (
        <>
            <ul className="ScrollList" style={{
                display: list.length === 0 ? "none" : "",
            }}>
                {pageItems.map((element) => (
                    <li className="ScrollListItem" key={element.user_id}>
                        <button className="CardButton" 
                            onClick={() => {
                            onHandleFetchTracksByUserId(element.user_id);
                            onSetArtistList([]);
                        }}>
                            <div className="ListItem">
                                <div className="ListCover">
                                    <CoverImage 
                                        styles={{borderRadius: '100%'}} 
                                        src={element.profile_picture} 
                                        placeholderSrc={`/assets/covers/${coverThemeSwap()}/placeholder-cover-person.svg`} 
                                        size={64} 
                                    />
                                </div>
                                <div className="ListText">
                                    <h4>{element.name}</h4>
                                    <h5>{element.handle}</h5>
                                </div>
                                <div className="ListMeta">
                                    <h6>
                                        {element.track_count + " "} 
                                        {element.track_count === 1 ? "track" : "tracks"}
                                    </h6>
                                </div>
                            </div>
                        </button>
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