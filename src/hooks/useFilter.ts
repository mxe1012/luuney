import { useState } from "react";

import type { FilterOption } from "../utils/types";

const timeFilterTypes: FilterOption[] = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "allTime", label: "All-time" },
];

const genreFilterTypes: FilterOption[] = [
    { value: "", label: "All Genres"},
    { value: "Electronic", label: "Electronic" },
    { value: "Hip-Hop/Rap", label: "Hip-Hop/Rap" },
    { value: "Metal", label: "Metal" },
    { value: "Rock", label: "Rock" },
    { value: "Alternative", label: "Alternative" },
    { value: "Experimental", label: "Experimental" },
    { value: "Pop", label: "Pop" },
    { value: "Soundtrack", label: "Soundtrack" },
    { value: "Ambient", label: "Ambient" },
    { value: "Dubstep", label: "Dubstep" },
    { value: "Folk", label: "Folk" },
    { value: "House", label: "House" },
    { value: "R&B/Soul", label: "R&B/Soul" },
    { value: "Trap", label: "Trap" },
    { value: "Classical", label: "Classical" },
    { value: "Drum & Bass", label: "Drum & Bass" },
    { value: "Latin", label: "Latin" },
];


export default function useFilter() {

    const [timeFilter, setTimeFilter] = useState(timeFilterTypes[0].value);
    const [genreFilter, setGenreFilter] = useState(genreFilterTypes[0].value);

    function handleTimeFilterType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setTimeFilter(type);
    }

    function handleGenreFilterType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setGenreFilter(type);
    }

    return {
        timeFilterTypes,
        genreFilterTypes,
        timeFilter,
        genreFilter,
        handleTimeFilterType,
        handleGenreFilterType
    }

}