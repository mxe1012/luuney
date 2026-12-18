import { fetchTrackFeed } from "../../utils/data";
import { genreFilterTypes, toTrackObjects } from "../../utils/helpers";
import { useFeed } from "../../hooks/useFeed";
import useFilter from "../../hooks/useFilter";
import ExtraTrackListPane from "./ExtraTrackListPane";

export default function LatestSection() {

    const genreFilters = useFilter(genreFilterTypes);

    const { list, isLoaded } = useFeed(
        genreFilters.filter,
        async () => toTrackObjects((await fetchTrackFeed("latest", genreFilters.filter)).data),
        { errorMessage: "Failed to fetch latest tracks." },
    );

    return (
        <ExtraTrackListPane
            isLoaded={isLoaded}
            list={list}
            heading="Latest Tracks"
            isFilterableByTime={false}
            isFilterableByGenre={true}
            genreFilter={genreFilters.filter}
            genreFilterType={genreFilters.options}
            onHandleGenreFilterType={genreFilters.handleFilter}
        />
    );
}
