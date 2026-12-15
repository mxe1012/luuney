import { useState, useEffect, useEffectEvent } from "react";

import type { Dispatch, SetStateAction } from "react";

interface LocalStorageOptions {
    // follows changes other tabs make to the same key, so a tab never saves over them with an old copy
    sync?: boolean;
}

function readStored<T>(key: string, fallback: T): T {

    // reading can throw too, e.g. when the browser blocks site storage, so it is caught along with invalid JSON
    try {
        const item = localStorage.getItem(key);

        if(!item) {
            return fallback
        }

        return JSON.parse(item);
    }
    catch(e) {
        console.error(e);
        return fallback
    }
}

export function useLocalStorage<T>(key: string, fallback: T, { sync = false }: LocalStorageOptions = {}): [T, Dispatch<SetStateAction<T>>] {

    const [value, setValue] = useState<T>(() => {
        return readStored(key, fallback)
    })

    useEffect(() => {
        try {
            localStorage.setItem(key, JSON.stringify(value))
        }
        catch(e) {
            console.error(e);
        }
    }, [key, value])

    // reads the key again rather than the event's value, so a key another tab removed, or filled with invalid JSON,
    // gives the fallback instead of null; an effect event so the listener always uses the latest fallback
    const onStorage = useEffectEvent((event: StorageEvent) => {
        if (event.key === key) setValue(readStored(key, fallback));
    });

    // only opted-in keys follow other tabs: syncing the player's state would make every open tab switch tracks together
    useEffect(() => {
        if (!sync) return;

        const handleStorage = (event: StorageEvent) => onStorage(event);

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, [sync]);

    return [value, setValue];

}
