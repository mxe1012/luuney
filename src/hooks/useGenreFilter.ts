import { useState } from "react";

import type { FilterOption } from "../utils/types";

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

export default function useGenreFilter() {

    const [genreFilter, setGenreFilter] = useState(genreFilterTypes[0].value);

    function handleGenreFilterType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setGenreFilter(type);
    }

    return {
        genreFilterTypes,
        genreFilter,
        handleGenreFilterType
    }

}