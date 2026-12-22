import { useRef } from "react";

// holds on to the last item stored, so it can be put back
export default function useUndo<T>() {

    const stored = useRef<T | null>(null);

    function storeItem(item: T) {
        stored.current = item;
    }

    function restoreItem() {
        return stored.current;
    }

    return { storeItem, restoreItem };
}
