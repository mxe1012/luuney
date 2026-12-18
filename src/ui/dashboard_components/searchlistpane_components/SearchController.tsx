import type { SearchControllerProps } from "../../../types/prop_types";
import FilterSelect from "../../FilterSelect";

export default function SearchController({searchType, searchTypes, searchTrack, searchArtist, searchGenreFilters, searchSortFilters, onHandleSearchTracks, onHandleSearchArtists, onHandleSearchType}: SearchControllerProps) {

    const searchTypeOptions = [
        { value: searchTypes[0], label: "Tracks" },
        { value: searchTypes[1], label: "Artists" },
    ];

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
                        <FilterSelect value={searchType} options={searchTypeOptions} label="Search type" className="PillButton Search" onChange={onHandleSearchType}/>
                        <FilterSelect value={searchGenreFilters.filter} options={searchGenreFilters.options} label="Genre filter" className="PillButton Search" onChange={searchGenreFilters.handleFilter}/>
                        <FilterSelect value={searchSortFilters.filter} options={searchSortFilters.options} label="Sort by" className="PillButton Search" onChange={searchSortFilters.handleFilter}/>
                    </div>
                </div>
            </div>
        </>
    )
}
