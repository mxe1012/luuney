import { useState } from "react";

import type { FilterOption } from "../utils/types/object_types";

export default function useFilter(options: FilterOption[]) {

    const [filter, setFilter] = useState(options[0].value);

    function handleFilter(e: React.ChangeEvent<HTMLSelectElement>) {
        setFilter(e.target.value);
    }

    return {
        options,
        filter,
        handleFilter
    }
}