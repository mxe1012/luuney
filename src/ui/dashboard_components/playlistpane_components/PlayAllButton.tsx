import { useLibrary } from "../../../hooks/LibraryContext";
import type { PlayAllButtonProps } from "../../../types/prop_types";

export default function PlayAllButton({list, visible}: PlayAllButtonProps) {

    const { isShuffle, onHandleFetch, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    function handlePlayAll() {
        // with shuffle on, a random track plays first and the rest are shuffled after it
        const startIndex = isShuffle ? Math.floor(Math.random() * list.length) : 0;

        onHandleFetch(list[startIndex].track_id);
        onSetTrackQueue(list);
        onSetCurrentTrackIndex(startIndex);
    }

    return (
        <>
            <button 
                style={{
                    display: (visible && list.length >= 1) ? "" : "none", 
                }}
                className="PillButton Filled" 
                onClick={handlePlayAll}>
                Play All
            </button>
        </>
    )
}