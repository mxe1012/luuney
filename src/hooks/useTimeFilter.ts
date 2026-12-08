import { useState } from "react";

import type { TimeFilterOption } from "../utils/types";

const filterTypes: TimeFilterOption[] = [
    { value: "week", label: "Week" },
    { value: "month", label: "Month" },
    { value: "allTime", label: "All-time" },
];

export default function useTimeFilter() {

    const [filter, setFilter] = useState(filterTypes[0].value);

    function handleFilterType(e: React.ChangeEvent<HTMLSelectElement>) {
        const type = e.target.value;
        setFilter(type);
    }

    return {
        filterTypes,
        filter,
        handleFilterType
    }

}