import { fetchTrackFeed } from "../../utils/data";
import { genreFilterTypes, timeFilterTypes, toTrackObjects } from "../../utils/helpers";
import { useFeed } from "../../hooks/useFeed";
import useFilter from "../../hooks/useFilter";
import ExtraTrackListPane from "./ExtraTrackListPane";

export default function TrendingSection() {

    const timeFilters = useFilter(timeFilterTypes);
    const genreFilters = useFilter(genreFilterTypes);

    const { list, isLoaded } = useFeed(
        `${timeFilters.filter}|${genreFilters.filter}`,
        async () => toTrackObjects((await fetchTrackFeed("trending", genreFilters.filter, timeFilters.filter)).data),
        { errorMessage: "Failed to fetch trending tracks." },
    );

    return (
        <ExtraTrackListPane
            isLoaded={isLoaded}
            list={list}
            heading="Trending Tracks"
            isFilterableByTime={true}
            isFilterableByGenre={true}
            timeFilter={timeFilters.filter}
            genreFilter={genreFilters.filter}
            timeFilterType={timeFilters.options}
            genreFilterType={genreFilters.options}
            onHandleTimeFilterType={timeFilters.handleFilter}
            onHandleGenreFilterType={genreFilters.handleFilter}
        />
    );
}
