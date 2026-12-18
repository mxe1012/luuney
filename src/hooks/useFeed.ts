import { useEffect, useEffectEvent, useState } from "react";

import { useSnackbar } from "./SnackbarContext";
import type { FeedOptions, FeedResult } from "../types/object_types";

// loads a feed whenever its key changes, e.g. when one of its filters does.
// the feed counts as loaded only once a result for the current key has arrived, so it shows a skeleton while
// the next one loads; a failed load still counts as loaded and keeps the previous list
export function useFeed<T>(key: string, load: () => Promise<T[]>, { errorMessage, errorDuration }: FeedOptions) {

    const [result, setResult] = useState<FeedResult<T> | null>(null);

    const { showSnackbar } = useSnackbar();

    // an effect event, so the feed reloads only when its key changes and always uses the latest loader
    const onLoad = useEffectEvent(() => load());

    const onError = useEffectEvent((e: unknown) => {
        showSnackbar(errorMessage, errorDuration);
        console.error(e);
    });

    useEffect(() => {
        // a result that arrives after the key changed or the section unmounted is dropped
        let isCurrent = true;

        onLoad()
            .then(list => {
                if (isCurrent) setResult({ key, list, hasFailed: false });
            })
            .catch(e => {
                if (!isCurrent) return;
                setResult(prev => ({ key, list: prev?.list ?? [], hasFailed: true }));
                onError(e);
            });

        return () => {
            isCurrent = false;
        };
    }, [key]);

    return {
        list: result?.list ?? [],
        isLoaded: result?.key === key,
        hasFailed: result?.key === key && result.hasFailed,
    };
}
