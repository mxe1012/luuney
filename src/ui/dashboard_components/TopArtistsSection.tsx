import { fetchTopArtists } from "../../utils/data";
import { toArtistObjects } from "../../utils/helpers";
import { useFeed } from "../../hooks/useFeed";
import ExtraArtistListPane from "./ExtraArtistListPane";

export default function TopArtistsSection() {

    const { list, isLoaded, hasFailed } = useFeed(
        "top",
        async () => toArtistObjects((await fetchTopArtists()).data),
        { errorMessage: "Error loading top artists!", errorDuration: 8000 },
    );

    // with no filters to keep in view, a failed load keeps the skeleton rather than showing an empty pane
    return (
        <ExtraArtistListPane
            isLoaded={isLoaded && !hasFailed}
            list={list}
            heading="Top Artists"
        />
    );
}
