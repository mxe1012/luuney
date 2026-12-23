import type { ChangeEvent } from "react";
import { REPEAT_MODES, shuffleWithPlayingFirst } from "../utils/helpers";
import { useSnackbar } from "./SnackbarContext";
import type { AudioPlayerControllerParams } from "../types/object_types";

const SKIP_PREV_THRESHOLD = 3;
const SEEK_STEP = 10;

// the core audio player controls are handled by this hook.
export default function useAudioPlayerController(params: AudioPlayerControllerParams) {

    const { showSnackbar } = useSnackbar();
    const audioRef = params.audioRef;

    function cycleRepeatMode() {
        const nextMode = REPEAT_MODES[(REPEAT_MODES.indexOf(params.repeatMode) + 1) % REPEAT_MODES.length];
        
        params.setRepeatMode(nextMode);
        showSnackbar("Repeat, " + nextMode);
    }

    function handleShuffle() {

        const nextIsShuffle = !params.isShuffle;
        const activeQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;
        const playing = activeQueue[params.currentTrackIndex];

        params.onSetIsShuffle(nextIsShuffle);

        if (nextIsShuffle) {
            params.onSetShuffleTrackQueue(shuffleWithPlayingFirst(params.tracks, playing));
            params.onSetCurrentTrackIndex(0);
            showSnackbar("Shuffle Enabled!")
        } 
        else {
            // tracks deleted while shuffled are only removed from the shuffle queue, so drop them here too
            const remaining = params.tracks.filter(track => params.shuffleTrackQueue.some(entry => entry.track_id === track.track_id));
            params.onSetTrackQueue(remaining);

            const originalIndex = remaining.findIndex(track => track.track_id === playing?.track_id);
            if (originalIndex !== -1) params.onSetCurrentTrackIndex(originalIndex);
            showSnackbar("Shuffle Disabled!")
        }

    }

    async function handleTogglePlay() {
        const audio = audioRef.current;
    
        if(!audio) return;

        // the placeholder has no stream url, so the track at the queue's current position is loaded instead.
        // autoPlay starts it once it loads; calling play() before then can fail and skip the track
        if(!params.track.url) {
            const currentQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;

            if(currentQueue.length === 0) {
                showSnackbar("No track loaded!\nPlay a track to get started!");
                return;
            }

            params.onHandleFetch(currentQueue[params.currentTrackIndex] ?? currentQueue[0]);
            return;
        }
    
        if (audio.paused) {
            try {
                await audio.play();
            }
            catch (e) {
                console.error("Playback failed: ", e);
                showSnackbar("Playback failed!");
            }
        }
        else {
            audio.pause();
        }
    }

    function handleSeek(e: ChangeEvent<HTMLInputElement>) {
        const audio = audioRef.current;
    
        if(!audio) return;
    
        const newTime = Number(e.target.value);
    
        audio.currentTime = newTime;
    
        params.setCurrentTime(newTime);
    }

    function handleSeekTo(time: number) {
        const audio = audioRef.current;
        if (!audio) return;

        audio.currentTime = time;
        params.setCurrentTime(time);
    }

    function handleSkipNext() {
        const currentQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;

        if (currentQueue.length  <= 1 && params.currentTrackIndex >= currentQueue.length - 1){
            showSnackbar("No other tracks in the queue!");
            return;
        } 

        if (params.currentTrackIndex === (currentQueue.length - 1) && params.repeatMode === "off") {
            showSnackbar("End of the queue reached!");
            return;
        }

        const next = params.currentTrackIndex < (currentQueue.length - 1) ? params.currentTrackIndex + 1 : 0;

        params.onSetCurrentTrackIndex(next)
        params.onHandleFetch(currentQueue[next])
    }

    function handleSkipPrev() {
        const audio = audioRef.current;
        if(!audio) return;

        const currentQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;

        if (params.currentTime > SKIP_PREV_THRESHOLD) {
            audio.currentTime = 0;
            params.setCurrentTime(0);
            return;
        }

        if (currentQueue.length <= 1){
            showSnackbar("No other tracks in the queue!");
            return;
        }

        // removing the first track while it is playing will set the index to "-1"
        // the check uses "<=" rather than "===" to catch this case 
        if (params.currentTrackIndex <= 0 && params.repeatMode === "off") {
            showSnackbar("Start of the queue reached!");
            return;
        }

        const prev = params.currentTrackIndex > 0 ? params.currentTrackIndex - 1 : (currentQueue.length - 1);
        
        params.onSetCurrentTrackIndex(prev);
        params.onHandleFetch(currentQueue[prev]);
    }

    function handleVolumeChange(e: ChangeEvent<HTMLInputElement>) {
        const audio = audioRef.current;
        if (!audio) return;

        const newVolume = Number(e.target.value);

        audio.volume = newVolume;

        if (audio.muted && newVolume > 0) {
            audio.muted = false;
        }

        showSnackbar("Volume: " + Math.round(newVolume * 100))
    };

    function handleShortcutVolumeChange(delta: number) {
        const audio = audioRef.current;
        if (!audio) return;

        const newVolume = Math.round(Math.min(1, Math.max(0, audio.volume + delta)) * 100) / 100;

        audio.volume = newVolume;

        if (audio.muted && newVolume > 0) {
            audio.muted = false;
        }

        showSnackbar("Volume: " + Math.round(newVolume * 100));
    }

    function handleFastForward() {
        const audio = audioRef.current;
        if(!audio) return;

        const newTime = audio.currentTime + SEEK_STEP;

        audio.currentTime = newTime;

        params.setCurrentTime(newTime > params.duration ? params.duration : newTime)
    }

    function handleRewind() {
        const audio = audioRef.current;
        if(!audio) return;

        const newTime = audio.currentTime - SEEK_STEP;

        audio.currentTime = newTime;

        params.setCurrentTime(newTime < 0 ? 0 : newTime)
    }

    function handleToggleMute() {
        const audio = audioRef.current;
        if (!audio) return;

        if (audio.muted && audio.volume === 0) {
            audio.volume = 0.5;
        }

        audio.muted = !audio.muted;
        showSnackbar(!params.isMuted ? "Audio muted!" : "Audio unmuted!")
    }

    function handleQueueShortcut(index: number) {
        const activeQueue = params.isShuffle ? params.shuffleTrackQueue : params.tracks;
        const newIndex = params.currentTrackIndex + index;

        if(activeQueue[newIndex] === undefined) return;

        params.onSetCurrentTrackIndex(newIndex);
        params.onHandleFetch(activeQueue[newIndex]);
    }

    return {
        cycleRepeatMode,
        handleShuffle,
        handleTogglePlay,
        handleSeek,
        handleSeekTo,
        handleSkipNext,
        handleSkipPrev,
        handleVolumeChange,
        handleShortcutVolumeChange,
        handleFastForward,
        handleRewind,
        handleToggleMute,
        handleQueueShortcut
    }
}
