// @vitest-environment jsdom
import { renderHook, act } from "@testing-library/react";
import type { DragEvent } from "react";
import { describe, it, expect, vi } from "vitest";
import { useDragReorder } from "../../hooks/useDragReorder";

// the parts of a drag event the hook uses
function dragEvent() {
    return {
        preventDefault: vi.fn(),
        dataTransfer: { setData: vi.fn(), effectAllowed: "" },
    } as unknown as DragEvent;
}

describe("useDragReorder", () => {
    it("makes each row draggable", () => {
        const { result } = renderHook(() => useDragReorder(vi.fn()));

        expect(result.current.dragProps(0).draggable).toBe(true);
    });

    it("reorders from the dragged row to the row it is dropped on", () => {
        const onReorder = vi.fn();
        const { result } = renderHook(() => useDragReorder(onReorder));

        act(() => result.current.dragProps(1).onDragStart(dragEvent()));
        act(() => result.current.dragProps(3).onDrop(dragEvent()));

        expect(onReorder).toHaveBeenCalledWith(1, 3);
    });

    it("does nothing when a row is dropped on itself", () => {
        const onReorder = vi.fn();
        const { result } = renderHook(() => useDragReorder(onReorder));

        act(() => result.current.dragProps(2).onDragStart(dragEvent()));
        act(() => result.current.dragProps(2).onDrop(dragEvent()));

        expect(onReorder).not.toHaveBeenCalled();
    });

    it("ignores a drop that didn't start from its own list", () => {
        const onReorder = vi.fn();
        const { result } = renderHook(() => useDragReorder(onReorder));

        act(() => result.current.dragProps(0).onDrop(dragEvent()));

        expect(onReorder).not.toHaveBeenCalled();
    });

    it("marks the dragged row and the row it is over, and clears both when the drag ends", () => {
        const { result } = renderHook(() => useDragReorder(vi.fn()));

        act(() => result.current.dragProps(0).onDragStart(dragEvent()));
        act(() => result.current.dragProps(2).onDragOver(dragEvent()));

        expect(result.current.dragProps(0)["data-drag"]).toBe("dragging");
        expect(result.current.dragProps(2)["data-drag"]).toBe("over");
        expect(result.current.dragProps(1)["data-drag"]).toBeUndefined();

        act(() => result.current.dragProps(0).onDragEnd());

        expect(result.current.dragProps(0)["data-drag"]).toBeUndefined();
        expect(result.current.dragProps(2)["data-drag"]).toBeUndefined();
    });
});
