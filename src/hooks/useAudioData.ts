import { useEffect, useRef } from "react";
import type { AudioData } from "../types/object_types";
import { useSnackbar } from "./SnackbarContext";

const STREAM_ERROR_SKIP_DELAY = 1500; // long enough to read the error before the next track's "Loading track..." replaces it

// this hook contains audio-related metadata
export default function useAudioData(params: AudioData) {

    const { showSnackbar } = useSnackbar();

    // read together, so the compiler sees plain values here rather than reads from an object that holds a ref
    const { audioRef, track, currentTime } = params;

    const restoredTime = useRef(currentTime);
    // with no saved track there is nothing to restore, so the first track picked still autoplays
    const hasRestoredPosition = useRef(!track.url);

    // streams that failed in a row; reset once a track actually starts playing
    const failedStreamsRef = useRef(0);
    const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // a pending skip is cancelled when the track changes, e.g. when the user picks another track while it waits
    useEffect(() => {
        return () => {
            if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
        };
    }, [track]);

    function handleLoadedMetadata() {
        const audio = audioRef.current;
        if (!audio) return;
        
        if (!hasRestoredPosition.current) {
            // the track loaded when the page opens waits for play; pausing before the browser autoplays cancels it
            audio.pause();

            // it resumes where it was left, unless that is at or past its end
            if (restoredTime.current > 0 && restoredTime.current < audio.duration) {
                audio.currentTime = restoredTime.current;
            }

            hasRestoredPosition.current = true;
        }

        params.setDuration(audio.duration);
    }
    
    function handleTimeUpdate() {
        const audio = audioRef.current;
    
        if(!audio) return;
        params.setCurrentTime(audio.currentTime);
        params.checkSleepTimer(audio);
    }

    function handleElementVolumeChange() {
        const audio = audioRef.current;
        if (!audio) return;

        params.setVolume(audio.volume);
        params.setIsMuted(audio.muted);
    }

    function handleOnEnded() {
        const currentQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;
        let nextIndex = params.currentTrackIndex + 1;

        if(currentQueue.length <= 1 && params.repeatMode === "all") {
            params.setCurrentTime(0);
            audioRef.current?.play();
            return
        }

        if (nextIndex >= currentQueue.length) {
            if (params.repeatMode === "off") {
                params.onIsPlaying(false); // end of queue
                return;
            }
            else if (params.repeatMode === "all") {
                nextIndex = 0;
            }
        }
        params.onSetCurrentTrackIndex(nextIndex);
        params.onHandleFetch(currentQueue[nextIndex]);
    }

    function handlePlaying() {
        failedStreamsRef.current = 0;
    }

    function handleError() {
        const audio = audioRef.current;
        const fallbackUrl = `https://api.audius.co/v1/tracks/${params.track.track_id}/stream`;

        // the track's own node failed, so let Audius pick a healthy node instead;
        // "#t=" makes the browser start from where playback stopped once the new stream loads
        if (audio && !audio.src.startsWith(fallbackUrl)) {
            const resumeAt = audio.currentTime;
            audio.src = resumeAt > 0 ? `${fallbackUrl}#t=${resumeAt}` : fallbackUrl;
            return;
        }

        const currentQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;

        failedStreamsRef.current++;

        // once every track in the queue has failed in a row, stop, so a streaming outage can't cycle through the queue forever
        if (currentQueue.length > 1 && failedStreamsRef.current >= currentQueue.length) {
            failedStreamsRef.current = 0;
            params.onIsPlaying(false);
            showSnackbar("Couldn't play any track in the queue.", { duration: 4000 });
            return;
        }

        const isQueueOver = params.repeatMode === "off" && params.currentTrackIndex >= currentQueue.length - 1;

        // with nothing left to skip to, stop, since skipping from the last track would start the queue over
        if (currentQueue.length <= 1 || isQueueOver) {
            failedStreamsRef.current = 0;
            params.onIsPlaying(false);
            showSnackbar(`Couldn't play:\n${params.track.title}`, { duration: 4000 });
            return;
        }

        showSnackbar(`Couldn't play:\n${params.track.title}\nSkipping...`, { duration: STREAM_ERROR_SKIP_DELAY });
        skipTimerRef.current = setTimeout(params.onSkipNext, STREAM_ERROR_SKIP_DELAY);
    }

    return {
        handleLoadedMetadata,
        handleTimeUpdate,
        handleElementVolumeChange,
        handleOnEnded,
        handlePlaying,
        handleError,
    }
}