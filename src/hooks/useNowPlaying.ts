import { useRef, useState } from "react";

import type { TrackObject } from "../types/object_types";

import { fetchTrackById } from "../utils/data";
import { coverThemeSwap, toTrackObject } from "../utils/helpers";
import { STORAGE_KEYS } from "../utils/storage";
import { useLocalStorage } from "./useLocalStorage";
import { useSnackbar } from "./SnackbarContext";

// the track in the player and whether it is playing.
// onLoaded is called with each track once it loads, e.g. to add it to the recents
export function useNowPlaying(onLoaded: (track: TrackObject) => void) {

    const [track, setTrack] = useLocalStorage<TrackObject>(STORAGE_KEYS.currentTrack, {
        track_id: -1,
        artwork: `/assets/covers/${coverThemeSwap()}/placeholder-cover-track.svg`,
        title: "Title",
        handle: "Artist",
        url: "",
        duration: 0
    });

    const [isPlaying, setIsPlaying] = useState(false);

    // counts each request, so a track that loads after a newer one was picked is ignored
    const latestTrackRequestId = useRef(0);

    const { showSnackbar } = useSnackbar();

    // loads a fresh copy of the given track into the player, which starts playing it once it loads
    async function loadTrack(entry: TrackObject) {

        showSnackbar("Loading track...", { isPersist: true });

        latestTrackRequestId.current++;

        const trackRequestId = latestTrackRequestId.current;

        try {
            const result = await fetchTrackById(entry.track_id);

            const newTrack = toTrackObject(result.data);

            if (latestTrackRequestId.current !== trackRequestId) return;

            setTrack(newTrack);
            showSnackbar("Now playing:\n" + newTrack.title + "\n" + newTrack.handle);
            onLoaded(newTrack);
        }
        catch(e) {
            if (latestTrackRequestId.current !== trackRequestId) return;
            console.error(e);

            // the given copy may still play; if it can't, the player's stream recovery skips it
            setTrack(entry);
            showSnackbar("Now playing:\n" + entry.title + "\n" + entry.handle);
        }
    }

    return { track, isPlaying, setIsPlaying, loadTrack };
}
