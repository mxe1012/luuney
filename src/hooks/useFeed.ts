import { useEffect, useEffectEvent, useState } from "react";

import { useSnackbar } from "./SnackbarContext";
import type { FeedOptions } from "../types/object_types";

// loads a feed whenever its key changes, e.g. when one of its filters does.
// it counts as loaded once the load for the current key has finished, so a skeleton shows while the next one loads;
// a failed load still counts as loaded and keeps the previous list
export function useFeed<T>(key: string, load: () => Promise<T[]>, { errorMessage, errorDuration }: FeedOptions) {

    const [list, setList] = useState<T[]>([]);
    const [loadedKey, setLoadedKey] = useState<string | null>(null);
    const [hasFailed, setHasFailed] = useState(false);

    const { showSnackbar } = useSnackbar();

    // effect events, so the feed reloads only when its key changes, yet always uses the latest loader and message
    const loadItems = useEffectEvent(load);

    const reportError = useEffectEvent((e: unknown) => {
        showSnackbar(errorMessage, { duration: errorDuration });
        console.error(e);
    });

    useEffect(() => {
        // a load that finishes after the key changed or the section unmounted is ignored
        let isCurrent = true;

        async function loadFeed() {
            try {
                const items = await loadItems();
                if (!isCurrent) return;
                setList(items);
                setHasFailed(false);
            }
            catch (e) {
                if (!isCurrent) return;
                setHasFailed(true);
                reportError(e);
            }
            setLoadedKey(key);
        }

        loadFeed();

        return () => {
            isCurrent = false;
        };
    }, [key]);

    const isLoaded = loadedKey === key;

    return { list, isLoaded, hasFailed: isLoaded && hasFailed };
}
