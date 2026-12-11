import { useSearchPane } from "../../hooks/SearchContext";

import SkeletonSearchListPane from "../skeletons/SkeletonSearchListPane";

import TrackSearchList from "./searchlistpane_components/TrackSearchList";
import ArtistSearchList from "./searchlistpane_components/ArtistSearchList";
import SearchController from "./searchlistpane_components/SearchController";

// the search state lives in SearchProvider, so other panes can show results here too
export default function SearchListPane() {

    const {
        searchType,
        searchTypes,
        trackList,
        artistList,
        searchTrack,
        searchArtist,
        isLoaded,
        searchGenreFilters,
        searchSortFilters,
        onHandleSearchType,
        onHandleSearchTracks,
        onHandleSearchArtists,
        onHandleFetchTracksByUserId,
        onSetArtistList,
    } = useSearchPane();

    return (
        <>
            <div className="GlassCard Pane SlideLeft">
                <SearchController
                    searchType={searchType}
                    searchTypes={searchTypes}
                    searchTrack={searchTrack}
                    searchArtist={searchArtist}
                    searchGenreFilters={searchGenreFilters}
                    searchSortFilters={searchSortFilters}
                    onHandleSearchTracks={onHandleSearchTracks}
                    onHandleSearchArtists={onHandleSearchArtists}
                    onHandleSearchType={onHandleSearchType}
                />
                <SkeletonSearchListPane isLoaded={isLoaded}>
                    <TrackSearchList
                        list={trackList}
                    />
                    <ArtistSearchList
                        list={artistList}
                        onHandleFetchTracksByUserId={onHandleFetchTracksByUserId}
                        onSetArtistList={onSetArtistList}
                    />
                </SkeletonSearchListPane>
            </div>
        </>
    );
}
