import { useState } from "react";

import type { TimeFilterOption } from "../utils/types";

const timeFilterTypes: TimeFilterOption[] = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "allTime", label: "All-time" },
];

export default function useTimeFilter() {

    const [timeFilter, setTimeFilter] = useState(timeFilterTypes[0].value);

    function handleTimeFilterType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setTimeFilter(type);
    }

    return {
        timeFilterTypes,
        timeFilter,
        handleTimeFilterType
    }

}