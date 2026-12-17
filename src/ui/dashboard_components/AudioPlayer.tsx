import type { AudioPlayerProps, AudioPlayerStateProps } from "../../utils/types/prop_types";
import type { AudioPlayerControlsContextType } from "../../utils/types/context_types";

import { useRef, useState, useEffect, type ChangeEvent } from "react";

import { useSnackbar } from "../../hooks/SnackbarContext";
import { shuffleWithPlayingFirst } from "../../utils/helpers";
import MainAudioPlayer from "./audioplayer_components/MainAudioPlayer";
import MiniAudioPlayer from "./audioplayer_components/MiniAudioPlayer";
import Visualizer from "./audioplayer_components/Visualizer";
import Equalizer from "./audioplayer_components/Equalizer";
import ExtraActions from "./audioplayer_components/ExtraActions";
import UpNextList from "./audioplayer_components/UpNextList";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { useMediaSession } from "../../hooks/useMediaSession";
import { usePlayerShortcuts } from "../../hooks/usePlayerShortcuts";
import { AudioPlayerControlsContext } from "../../hooks/AudioPlayerControlsContext";
import { STORAGE_KEYS } from "../../utils/storage";
import { useLibrary } from "../../hooks/LibraryContext";
import ShortcutHelpOverlay from "./audioplayer_components/ShortcutHelpOverlay";

const SCROLL_THRESHOLD = 555; 
const SKIP_PREV_THRESHOLD = 3;
const STREAM_ERROR_SKIP_DELAY = 1500; // long enough to read the error before the next track's "Loading track..." replaces it
const SEEK_STEP = 10;
const SLEEP_FADE_MS = 20000; // the sleep timer fades the volume out over its last 20 seconds

export default function AudioPlayer({track, tracks, currentTrackIndex, isPlaying, isFavorited, isShuffle, shuffleTrackQueue, onSetIsShuffle, onSetShuffleTrackQueue, onSetTrackQueue, onRemoveFromQueue, onMoveInUpNext, onClearQueue}: AudioPlayerProps) {

    // onSetTrackQueue stays a prop: the library's version starts a queue from a list and records that list as its source,
    // while the player only reorders the current queue and must keep its source
    const { onHandleFetch, onIsPlaying, onAddToFavorites, onSetCurrentTrackIndex } = useLibrary();

    const [currentTime, setCurrentTime] = useLocalStorage<number>(STORAGE_KEYS.currentTrackTime, 0);
    const [duration, setDuration] = useState(0);
    
    const [volume, setVolume] = useLocalStorage<number>(STORAGE_KEYS.userVolume, 1);
    const [isMuted, setIsMuted] = useState(false);

    const [isUpNextVisible, setIsUpNextVisible] = useState(false);
    const [isShortcutOverlayVisible, setIsShortcutOverlayVisible] = useState(false);
    const [isEqualizerVisible, setIsEqualizerVisible] = useState(false);

    const [isScrolled, setIsScrolled] = useState(false);

    const audioRef = useRef<HTMLAudioElement>(null);

    // streams that failed in a row; reset once a track actually starts playing
    const failedStreamsRef = useRef(0);
    const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const REPEAT_MODES = ["off", "one", "all"] as const;
    type RepeatMode = (typeof REPEAT_MODES)[number];

    const [repeatMode, setRepeatMode] = useLocalStorage<RepeatMode>(STORAGE_KEYS.repeatMode, "off");

    const progressTrack = duration > 0 ? (currentTime / duration) * 100 : 0;
    const progressVolume = (volume > 0 && !isMuted) ? volume * 100 : 0;

    // the tracks after the one playing, in the order they will play
    const upNext = (isShuffle ? shuffleTrackQueue : tracks).slice(currentTrackIndex + 1);

    const restoredTime = useRef(currentTime);
    // with no saved track there is nothing to restore, so the first track picked still autoplays
    const hasRestoredPosition = useRef(!track.url);

    // a saved queue is already in place on the first render, with its own shuffled order,
    // so it is only reshuffled once the queue actually changes
    const previousTracksRef = useRef(tracks);

    const [isSleepTimerEnabled, setIsSleepTimerEnabled] = useState(false);
    const [sleepEndsAt, setSleepEndsAt] = useState(Date.now);

    // the volume from before the sleep timer's fade started, so it can be put back
    const fadeVolumeRef = useRef<number | null>(null);
    
    const { showSnackbar } = useSnackbar();

    function cycleRepeatMode() {
        const nextMode = REPEAT_MODES[(REPEAT_MODES.indexOf(repeatMode) + 1) % REPEAT_MODES.length];
        
        setRepeatMode(nextMode);
        showSnackbar("Repeat, " + nextMode);
    }

    function handleUpNextVisibility() {
        const current = isUpNextVisible;
        setIsUpNextVisible(!current)
    }

    function handleShortcutOverlayVisibility() {
        const current = isShortcutOverlayVisible;
        setIsShortcutOverlayVisible(!current)
    }

    function handleEqualizerVisibility() {
        const current = isEqualizerVisible;
        setIsEqualizerVisible(!current)
    }

    function handleShuffle() {

        const nextIsShuffle = !isShuffle;
        const activeQueue = isShuffle ? shuffleTrackQueue : tracks;
        const playing = activeQueue[currentTrackIndex];

        onSetIsShuffle(nextIsShuffle);

        if (nextIsShuffle) {
            onSetShuffleTrackQueue(shuffleWithPlayingFirst(tracks, playing));
            onSetCurrentTrackIndex(0);
            showSnackbar("Shuffle Enabled!")
        } 
        else {
            // tracks deleted while shuffled are only removed from the shuffle queue, so drop them here too
            const remaining = tracks.filter(track => shuffleTrackQueue.some(entry => entry.track_id === track.track_id));
            onSetTrackQueue(remaining);

            const originalIndex = remaining.findIndex(track => track.track_id === playing?.track_id);
            if (originalIndex !== -1) onSetCurrentTrackIndex(originalIndex);
            showSnackbar("Shuffle Disabled!")
        }

    }

    function handleQueueShortcut(index: number) {
        const activeQueue = isShuffle ? shuffleTrackQueue : tracks;
        const newIndex = currentTrackIndex + index;

        if(activeQueue[newIndex] === undefined) return;

        onSetCurrentTrackIndex(newIndex);
        onHandleFetch(activeQueue[newIndex].track_id);
    }

    async function handleTogglePlay() {
        const audio = audioRef.current;
    
        if(!audio) return;

        // the placeholder has no stream url, so the track at the queue's current position is loaded instead.
        // autoPlay starts it once it loads; calling play() before then can fail and skip the track
        if(!track.url) {
            const currentQueue = isShuffle ? shuffleTrackQueue : tracks;

            if(currentQueue.length === 0) {
                showSnackbar("No track loaded!\nPlay a track to get started!");
                return;
            }

            onHandleFetch((currentQueue[currentTrackIndex] ?? currentQueue[0]).track_id);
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

        setDuration(audio.duration);
    }
    
    function handleTimeUpdate() {
        const audio = audioRef.current;
    
        if(!audio) return;
        setCurrentTime(audio.currentTime);
        checkSleepTimer(audio);
    }

    // puts back the volume from before the sleep timer's fade, if the fade had started
    function restoreFadedVolume() {
        const audio = audioRef.current;
        if (audio && fadeVolumeRef.current !== null) audio.volume = fadeVolumeRef.current;
        fadeVolumeRef.current = null;
    }

    // starts a sleep timer for the given minutes, or turns it off with null
    function handleSetSleepTimer(minutes: number | null) {
        restoreFadedVolume();

        if (minutes === null) {
            setIsSleepTimerEnabled(false);
            showSnackbar("Sleep timer off");
            return;
        }

        setSleepEndsAt(Date.now() + minutes * 60 * 1000);
        setIsSleepTimerEnabled(true);
        showSnackbar(`Sleep timer: ${minutes} minutes`);
    }

    // checked as the track plays, since timeupdate keeps firing in a background tab where timers are slowed down
    function checkSleepTimer(audio: HTMLAudioElement) {
        if (!isSleepTimerEnabled) return;

        const remaining = sleepEndsAt - Date.now();

        if (remaining <= 0) {
            audio.pause();
            restoreFadedVolume();
            setIsSleepTimerEnabled(false);
            showSnackbar("Sleep timer ended");
            return;
        }

        if (remaining <= SLEEP_FADE_MS) {
            if (fadeVolumeRef.current === null) fadeVolumeRef.current = audio.volume;
            audio.volume = fadeVolumeRef.current * (remaining / SLEEP_FADE_MS);
        }
    }

    // the timer keeps counting while paused, so one that ran out in the meantime is simply turned off
    function handlePlay() {
        onIsPlaying(true);

        if (isSleepTimerEnabled && Date.now() >= sleepEndsAt) {
            restoreFadedVolume();
            setIsSleepTimerEnabled(false);
        }
    }
    
    function handleSeek(e: ChangeEvent<HTMLInputElement>) {
        const audio = audioRef.current;
    
        if(!audio) return;
    
        const newTime = Number(e.target.value);
    
        audio.currentTime = newTime;
    
        setCurrentTime(newTime);
    }

    function handleSeekTo(time: number) {
        const audio = audioRef.current;
        if (!audio) return;

        audio.currentTime = time;
        setCurrentTime(time);
    }

    function handleFastForward() {
        const audio = audioRef.current;
        if(!audio) return;

        const newTime = audio.currentTime + SEEK_STEP;

        audio.currentTime = newTime;

        setCurrentTime(newTime > duration ? duration : newTime)
    }

    function handleRewind() {
        const audio = audioRef.current;
        if(!audio) return;

        const newTime = audio.currentTime - SEEK_STEP;

        audio.currentTime = newTime;

        setCurrentTime(newTime < 0 ? 0 : newTime)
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

    function handleToggleMute() {
        const audio = audioRef.current;
        if (!audio) return;

        if (audio.muted && audio.volume === 0) {
            audio.volume = 0.5;
        }

        audio.muted = !audio.muted;
        showSnackbar(!isMuted ? "Audio muted!" : "Audio unmuted!")
    };

    function handleElementVolumeChange() {
        const audio = audioRef.current;
        if (!audio) return;

        setVolume(audio.volume);
        setIsMuted(audio.muted);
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

    function handleSkipNext() {
        const currentQueue = isShuffle ? shuffleTrackQueue : tracks;

        if (currentQueue.length  <= 1 ) return;

        const next = currentTrackIndex < (currentQueue.length - 1) ? currentTrackIndex + 1 : 0;

        onSetCurrentTrackIndex(next)
        onHandleFetch(currentQueue[next].track_id)
    }

    function handleSkipPrev() {
        const audio = audioRef.current;
        if(!audio) return;

        const currentQueue = isShuffle ? shuffleTrackQueue : tracks;

        if (currentQueue.length  <= 1 ) return;

        const prev = currentTrackIndex > 0 ? currentTrackIndex - 1 : (currentQueue.length - 1);
        
        if (currentTime > SKIP_PREV_THRESHOLD) {
            audio.currentTime = 0;
            setCurrentTime(audio.currentTime);
        }
        else {
        onSetCurrentTrackIndex(prev)
        onHandleFetch(currentQueue[prev].track_id)
        }
    }

    function handleOnEnded() {
        const currentQueue = isShuffle ? shuffleTrackQueue : tracks;
        let nextIndex = currentTrackIndex + 1;

        if(currentQueue.length <= 1 && repeatMode === "all") {
            setCurrentTime(0);
            audioRef.current?.play();
            return
        }

        if (nextIndex >= currentQueue.length) {
            if (repeatMode === "off") {
                onIsPlaying(false); // end of queue
                return;
            }
            else if (repeatMode === "all") {
                nextIndex = 0;
            }
        }
        onSetCurrentTrackIndex(nextIndex);
        onHandleFetch(currentQueue[nextIndex].track_id);
    }

    function handleError() {
        const audio = audioRef.current;
        const fallbackUrl = `https://api.audius.co/v1/tracks/${track.track_id}/stream`;

        // the track's own node failed, so let Audius pick a healthy node instead;
        // "#t=" makes the browser start from where playback stopped once the new stream loads
        if (audio && !audio.src.startsWith(fallbackUrl)) {
            const resumeAt = audio.currentTime;
            audio.src = resumeAt > 0 ? `${fallbackUrl}#t=${resumeAt}` : fallbackUrl;
            return;
        }

        const currentQueue = isShuffle ? shuffleTrackQueue : tracks;

        failedStreamsRef.current++;

        if (currentQueue.length <= 1) {
            failedStreamsRef.current = 0;
            onIsPlaying(false);
            showSnackbar(`Couldn't play:\n${track.title}`, 4000);
            return;
        }

        // once every track in the queue has failed in a row, stop, so a streaming outage can't cycle through the queue forever
        if (failedStreamsRef.current >= currentQueue.length) {
            failedStreamsRef.current = 0;
            onIsPlaying(false);
            showSnackbar("Couldn't play any track in the queue.", 4000);
            return;
        }

        showSnackbar(`Couldn't play:\n${track.title}\nSkipping...`, STREAM_ERROR_SKIP_DELAY);
        skipTimerRef.current = setTimeout(handleSkipNext, STREAM_ERROR_SKIP_DELAY);
    }

    // a pending skip is cancelled when the track changes, e.g. when the user picks another track while it waits
    useEffect(() => {
        return () => {
            if (skipTimerRef.current) clearTimeout(skipTimerRef.current);
        };
    }, [track]);

    useEffect(() => {
        if (previousTracksRef.current === tracks) return;
        previousTracksRef.current = tracks;

        if (!isShuffle) return;

        onSetShuffleTrackQueue(shuffleWithPlayingFirst(tracks, tracks[currentTrackIndex]));
        onSetCurrentTrackIndex(0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tracks]);

    useEffect(() => {

        const handleScroll = () => {
            const scrollTop = document.body.scrollTop || document.documentElement.scrollTop;
            setIsScrolled(scrollTop > SCROLL_THRESHOLD);
        }
        
        window.addEventListener("scroll", handleScroll)
        return () => window.removeEventListener("scroll", handleScroll)

    }, [])

    useMediaSession(track, currentTime, duration, {
        onTogglePlay: handleTogglePlay,
        onSkipNext: handleSkipNext,
        onSkipPrev: handleSkipPrev,
        onRewind: handleRewind,
        onFastForward: handleFastForward,
        onSeekTo: handleSeekTo,
    });

    // the element always starts at full volume, so the saved volume is applied to it once it mounts
    useEffect(() => {
        if (audioRef.current) audioRef.current.volume = volume;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    usePlayerShortcuts({
        onTogglePlay: handleTogglePlay,
        onToggleMute: handleToggleMute,
        onChangeVolume: handleShortcutVolumeChange,
        onRewind: handleRewind,
        onFastForward: handleFastForward,
        onSkipNext: handleSkipNext,
        onSkipPrev: handleSkipPrev,
        onAddToFavorites: onAddToFavorites,
        onToggleUpNextVisible: setIsUpNextVisible,
        onToggleShortcutOverlay: setIsShortcutOverlayVisible,
        onQueueShortcut: handleQueueShortcut,
        onCycleRepeatMode: cycleRepeatMode,
        onToggleShuffle: handleShuffle,
        onToggleEqualizer: setIsEqualizerVisible
    }, track);

    const controls: AudioPlayerControlsContextType = {
        onHandleSeek: handleSeek,
        onHandleShuffle:  handleShuffle,
        onHandleRewind:  handleRewind,
        onHandleSkipNext: handleSkipNext,
        onHandleSkipPrev: handleSkipPrev,
        onHandleTogglePlay: handleTogglePlay,
        onHandleFastForward:  handleFastForward,
        onHandleToggleMute: handleToggleMute,
        onHandleVolumeChange: handleVolumeChange,
        onCycleRepeatMode: cycleRepeatMode,
        onSetSleepTimer: handleSetSleepTimer,
    }

    const uiProps: AudioPlayerStateProps = {
        track,
        duration,
        currentTime,
        isPlaying,
        isFavorited,
        isShuffle,
        isScrolled,
        isMuted,
        volume,
        repeatMode,
        REPEAT_MODES,
        progressTrack,
        progressVolume,
        onHandleUpNextVisibility: handleUpNextVisibility
    }

    return (
        <>
            <audio
                loop={repeatMode === "one"}
                autoPlay
                crossOrigin="anonymous" 
                ref={audioRef}
                src={track.url || undefined}
                onPlay={handlePlay}
                onPlaying={() => { failedStreamsRef.current = 0; }}
                onPause={() => onIsPlaying(false)}
                onEnded={handleOnEnded}
                onLoadedData={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onVolumeChange={handleElementVolumeChange} 
                onError={handleError}
            />
            {/* the extra actions' sleep timer reads the player's controls, so it sits inside the same context */}
            <AudioPlayerControlsContext value={controls}>
                <MainAudioPlayer {...uiProps} />
                <MiniAudioPlayer {...uiProps} />
                {/* only one is mounted at a time, so the hidden one isn't drawing or listening in the background */}
                {isEqualizerVisible
                    ? <Equalizer audioRef={audioRef} isPlaying={isPlaying}/>
                    : <Visualizer audioRef={audioRef} isPlaying={isPlaying}/>}
                <ExtraActions
                    isSleepTimerEnabled={isSleepTimerEnabled}
                    sleepEndsAt={sleepEndsAt}
                    isEqualizerVisible={isEqualizerVisible}
                    onHandleShortcutOverlayVisibility={handleShortcutOverlayVisibility}
                    onHandleEqualizerVisibility={handleEqualizerVisibility} />
            </AudioPlayerControlsContext>
            <UpNextList queue={upNext} isUpNextVisible={isUpNextVisible} onRemoveFromQueue={onRemoveFromQueue} onMoveInUpNext={onMoveInUpNext} onClearQueue={onClearQueue}/>
            <ShortcutHelpOverlay isShortcutOverlayVisible={isShortcutOverlayVisible} />
        </>
    )
}
