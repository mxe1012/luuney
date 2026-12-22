import { useRef } from "react";

// holds on to the last item stored, and puts it back through setItem when restored
export default function useUndo<T>(setItem: (item: T) => void) {

    const stored = useRef<T | null>(null);

    function storeItem(item: T) {
        stored.current = item;
    }

    function restoreItem() {
        if (stored.current !== null) setItem(stored.current);
    }

    return { storeItem, restoreItem };
}
