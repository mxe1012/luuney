import type { SearchControllerProps } from "../../../utils/types/prop_types";

export default function SearchController({searchType, searchTypes, searchTrack, searchArtist, searchGenreFilters, searchSortFilters, onHandleSearchTracks, onHandleSearchArtists, onHandleSearchType}: SearchControllerProps) {

    return (
        <>
            <div className="SearchPane">
                <div className="RowCenter ColumnStart SmallGap">
                    <div>
                        <input 
                            className="SearchInput"
                            value={searchType === searchTypes[0] ? searchTrack : searchArtist} 
                            placeholder={searchType === searchTypes[0] ? "Search Tracks..." : "Search Artists..."}
                            onChange={searchType === searchTypes[0] ? onHandleSearchTracks : onHandleSearchArtists}>
                        </input>
                    </div>
                    <div className="RowBetween SmallGap">
                        <select value={searchType} className="PillButton Search" onChange={onHandleSearchType} aria-label="Search type">
                            <option value={searchTypes[0]}>Tracks</option>
                            <option value={searchTypes[1]}>Artists</option>
                        </select>
                        <select value={searchGenreFilters.filter} className="PillButton Search" onChange={searchGenreFilters.handleFilter} aria-label="Genre filter">
                            {searchGenreFilters.options.map((type) => (
                                <option key={type.value} value={type.value}>{type.label}</option>
                            ))}
                        </select>
                        <select value={searchSortFilters.filter} className="PillButton Search" onChange={searchSortFilters.handleFilter} aria-label="Sort by">
                            {searchSortFilters.options.map((type) => (
                                <option key={type.value} value={type.value}>{type.label}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
        </>
    )
}
