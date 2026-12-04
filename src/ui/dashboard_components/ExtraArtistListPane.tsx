import usePagination from "../../hooks/usePagination";
import { coverThemeSwap, toTrackObjects } from "../../utils/helpers";
import type { ArtistObject, ExtraArtistListPaneProps } from "../../utils/types";
import { fetchTracksByUser } from "../../utils/data";
import { useLibrary } from "../../hooks/LibraryContext";
import { useSnackbar } from "../../hooks/SnackbarContext";
import { useSearchPane } from "../../hooks/SearchContext";
import CoverImage from "../CoverImage";
import PaginationController from "../PaginationController";
import SkeletonExtraListPane from "../skeletons/SkeletonExtraListPane";

export default function ExtraArtistListPane({list, heading, isLoaded}: ExtraArtistListPaneProps) {

    const { pageItems, page, pageCount, hasPrev, hasNext, next, prev } = usePagination(list, 10);

    const { onHandleFetch, onIsPlaying, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    const { showSnackbar } = useSnackbar();

    const { onShowTracks } = useSearchPane();

    async function handlePlayArtist(artist: ArtistObject) {
        try {
            const result = await fetchTracksByUser(artist.user_id);
            const tracks = toTrackObjects(result.data);

            if (tracks.length === 0) {
                showSnackbar(`No playable tracks by\n${artist.name}`);
                return;
            }

            onHandleFetch(tracks[0].track_id);
            onIsPlaying(false);
            onSetCurrentTrackIndex(0);
            onSetTrackQueue(tracks);
            onShowTracks(tracks);
        }
        catch (e) {
            showSnackbar("Could not load tracks by artist.");
            console.error(e);
        }
    }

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
                                        onClick={() => handlePlayArtist(element)}>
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
