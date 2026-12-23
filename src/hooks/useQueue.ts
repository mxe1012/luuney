import type { TrackObject } from "../types/object_types";

import { useEffect, useRef } from "react";
import { useLocalStorage } from "./useLocalStorage";
import { useSnackbar } from "./SnackbarContext";
import { STORAGE_KEYS } from "../utils/storage";
import { isSameEntry, moveItem, shuffleWithPlayingFirst } from "../utils/helpers";

// the play queue: its tracks, the shuffled order, the playing position, and the list it was started from
export function useQueue(track: TrackObject) {

    const [trackQueue, setTrackQueue] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.trackQueue, []);

    const [currentTrackIndex, setCurrentTrackIndex] = useLocalStorage(STORAGE_KEYS.currentTrackIndex, 0);

    const [isShuffle, setIsShuffle] = useLocalStorage<boolean>(STORAGE_KEYS.isShuffle, false);

    const [shuffleTrackQueue, setShuffleTrackQueue] = useLocalStorage<TrackObject[]>(STORAGE_KEYS.shuffleTrackQueue, []);

    // the list the queue was started from: "recents", "favorites", a playlist id, or null for any other list
    const [queueSource, setQueueSource] = useLocalStorage<string | null>(STORAGE_KEYS.queueSource, null)

    const { showSnackbar } = useSnackbar();

    // a saved queue is already in place on the first render, with its own shuffled order,
    // so it is only reshuffled once the queue actually changes
    const previousTrackQueueRef = useRef(trackQueue);

    useEffect(() => {
        if (previousTrackQueueRef.current === trackQueue) return;
        previousTrackQueueRef.current = trackQueue;

        if (!isShuffle) return;

        setShuffleTrackQueue(shuffleWithPlayingFirst(trackQueue, trackQueue[currentTrackIndex]));
        setCurrentTrackIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [trackQueue]);

    function setTrackQueueKeepingShuffle(list: TrackObject[]) {
        previousTrackQueueRef.current = list;
        setTrackQueue(list);
    }

    function setQueue(list: TrackObject[], source: string | null) {
        setQueueSource(source);
        setTrackQueue([...list]);
    }

    function removeFromQueue(entry: TrackObject) {
        const activeQueue = isShuffle ? shuffleTrackQueue : trackQueue;
        const removedIndex = activeQueue.findIndex((element) => element.track_id === entry.track_id);

        if (removedIndex === -1) return;

        // keep the index on the playing track; if the playing track itself is removed,
        // it finishes and playback continues with the track that followed it
        if (removedIndex <= currentTrackIndex) setCurrentTrackIndex(currentTrackIndex - 1);

        const filteredQueue = activeQueue.filter((element) => element.track_id !== entry.track_id);

        // while shuffled only the shuffle queue changes, since changing trackQueue would reshuffle it
        if (isShuffle) setShuffleTrackQueue(filteredQueue);
        else setTrackQueue(filteredQueue);
    }

    // only a queue started from the same list is affected when a track is removed from that list
    function removeFromSource(source: string, entry: TrackObject) {
        if (source === queueSource) removeFromQueue(entry);
    }

    function playInQueue(entry: TrackObject, mode: "next" | "last") {
        const activeQueue = isShuffle ? shuffleTrackQueue : trackQueue;

        // with no queue, e.g. after a reload, the playing track starts one so the entry has a place after it
        if (activeQueue.length === 0) {
            setTrackQueue([track, entry]);
            setCurrentTrackIndex(0);
            showSnackbar(`Added to queue:\n${entry.title}\n${entry.handle}`)
            return;
        }

        // a track already in the queue moves instead of appearing twice; the playing track stays where it is
        const existingIndex = activeQueue.findIndex((element) => element.track_id === entry.track_id);
        if (existingIndex !== -1 && existingIndex === currentTrackIndex) return;

        const queue = existingIndex === -1 ? activeQueue : activeQueue.filter((_, index) => index !== existingIndex);
        const playingIndex = existingIndex !== -1 && existingIndex < currentTrackIndex ? currentTrackIndex - 1 : currentTrackIndex;

        const updatedQueue = mode === "next"
            ? queue.toSpliced(playingIndex + 1, 0, entry) // play next after current track
            : [...queue, entry] // play last at the end of the queue
        ;

        showSnackbar(mode === "next"
            ? `Playing next:\n${entry.title}\n${entry.handle}`
            : `Playing last:\n${entry.title}\n${entry.handle}`
        );

        setCurrentTrackIndex(playingIndex);

        // while shuffled only the shuffle queue changes, since changing trackQueue would reshuffle it
        if (isShuffle) setShuffleTrackQueue(updatedQueue);
        else setTrackQueue(updatedQueue);

        // a new track also joins the original order, or turning shuffle off would drop it
        if (isShuffle && !trackQueue.some((element) => isSameEntry(element, entry))) {
            const playing = activeQueue[currentTrackIndex];
            const position = mode === "next"
                ? trackQueue.findIndex((element) => element.track_id === playing?.track_id) + 1
                : trackQueue.length;

            setTrackQueueKeepingShuffle(trackQueue.toSpliced(position, 0, entry));
        }
    }

    // moves a track within the up next list, whose positions start right after the playing track
    function moveInUpNext(from: number, to: number) {
        const activeQueue = isShuffle ? shuffleTrackQueue : trackQueue;
        const offset = currentTrackIndex + 1;
        const updatedQueue = moveItem(activeQueue, offset + from, offset + to);

        // while shuffled only the shuffle queue changes, since changing trackQueue would reshuffle it
        if (isShuffle) setShuffleTrackQueue(updatedQueue);
        else setTrackQueue(updatedQueue);
    }

    function clearQueue(source?: string) {
        if (source !== undefined && source !== queueSource) return;

        setTrackQueue([]);
        setShuffleTrackQueue([]);
        setCurrentTrackIndex(0);
    }

    return {
        trackQueue,
        setTrackQueue,
        shuffleTrackQueue,
        setShuffleTrackQueue,
        currentTrackIndex,
        setCurrentTrackIndex,
        isShuffle,
        setIsShuffle,
        setQueue,
        removeFromQueue,
        removeFromSource,
        playInQueue,
        moveInUpNext,
        clearQueue,
    };
}
