import { createContext, useContext } from "react";

import type { ChildrenProps } from "../utils/types/prop_types";
import type { SearchContextType } from "../utils/types/context_types";

import { useSearch } from "./useSearch";

const SearchContext = createContext<SearchContextType | undefined>(undefined);

// holds the search pane's state above the dashboard's panes, so other panes can show results in it
export default function SearchProvider({ children }: ChildrenProps) {
    const search = useSearch();

    return (
        <SearchContext value={search}>
            {children}
        </SearchContext>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSearchPane() {
    const context = useContext(SearchContext);
    if (!context) {
        throw new Error("useSearchPane must be used within a SearchProvider");
    }
    return context;
}
