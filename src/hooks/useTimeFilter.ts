import { useState } from "react";

const filterTypes = ["week", "month", "allTime"];

export default function useTimeFilter() {

    const [filter, setFilter] = useState(filterTypes[0]);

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