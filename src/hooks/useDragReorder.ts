import { useState, type DragEvent } from "react";

// drag-to-reorder for a list: spread dragProps(index) onto each row, and onReorder is called with
// the dragged row's index and the index of the row it was dropped on.
// the row being dragged gets data-drag="dragging" and the row it is over gets data-drag="over", for styling
export function useDragReorder(onReorder: (from: number, to: number) => void) {

    const [dragIndex, setDragIndex] = useState<number | null>(null);
    const [overIndex, setOverIndex] = useState<number | null>(null);

    function reset() {
        setDragIndex(null);
        setOverIndex(null);
    }

    function dragProps(index: number) {
        return {
            draggable: true,
            "data-drag": index === dragIndex ? "dragging" : index === overIndex ? "over" : undefined,
            onDragStart: (e: DragEvent) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", ""); // Firefox only starts a drag that carries data
                setDragIndex(index);
            },
            onDragOver: (e: DragEvent) => {
                if (dragIndex === null) return; // only rows from this list can be dropped here
                e.preventDefault();
                setOverIndex(index);
            },
            onDrop: (e: DragEvent) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== index) onReorder(dragIndex, index);
                reset();
            },
            onDragEnd: reset,
        };
    }

    return { dragProps };
}
