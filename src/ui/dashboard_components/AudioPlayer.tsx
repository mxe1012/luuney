import type { AudioPlayerProps, AudioPlayerStateProps } from "../../types/prop_types";
import type { AudioPlayerControlsContextType } from "../../types/context_types";

import { useRef, useState, useEffect } from "react";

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
import useAudioPlayerController from "../../hooks/useAudioPlayerController";

const SCROLL_THRESHOLD = 555; 
const STREAM_ERROR_SKIP_DELAY = 1500; // long enough to read the error before the next track's "Loading track..." replaces it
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

    const controller = useAudioPlayerController({
        audioRef,
        track, 
        currentTime,
        duration,
        tracks,
        shuffleTrackQueue,
        currentTrackIndex,
        REPEAT_MODES, 
        repeatMode,
        isShuffle,
        isMuted,
        onHandleFetch,
        onSetCurrentTrackIndex,
        setCurrentTime,
        setRepeatMode,
        onSetIsShuffle,
        onSetTrackQueue,
        onSetShuffleTrackQueue
    });

    const { showSnackbar } = useSnackbar();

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

    function handleQueueShortcut(index: number) {
        const activeQueue = isShuffle ? shuffleTrackQueue : tracks;
        const newIndex = currentTrackIndex + index;

        if(activeQueue[newIndex] === undefined) return;

        onSetCurrentTrackIndex(newIndex);
        onHandleFetch(activeQueue[newIndex].track_id);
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

    function handleSeekTo(time: number) {
        const audio = audioRef.current;
        if (!audio) return;

        audio.currentTime = time;
        setCurrentTime(time);
    }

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
        skipTimerRef.current = setTimeout(controller.handleSkipNext, STREAM_ERROR_SKIP_DELAY);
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
        onTogglePlay: controller.handleTogglePlay,
        onSkipNext: controller.handleSkipNext,
        onSkipPrev: controller.handleSkipPrev,
        onRewind: controller.handleRewind,
        onFastForward: controller.handleFastForward,
        onSeekTo: handleSeekTo,
    });

    // the element always starts at full volume, so the saved volume is applied to it once it mounts
    useEffect(() => {
        if (audioRef.current) audioRef.current.volume = volume;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    usePlayerShortcuts({
        onTogglePlay: controller.handleTogglePlay,
        onToggleMute: controller.handleToggleMute,
        onChangeVolume: handleShortcutVolumeChange,
        onRewind: controller.handleRewind,
        onFastForward: controller.handleFastForward,
        onSkipNext: controller.handleSkipNext,
        onSkipPrev: controller.handleSkipPrev,
        onAddToFavorites: onAddToFavorites,
        onToggleUpNextVisible: setIsUpNextVisible,
        onToggleShortcutOverlay: setIsShortcutOverlayVisible,
        onQueueShortcut: handleQueueShortcut,
        onCycleRepeatMode: controller.cycleRepeatMode,
        onToggleShuffle: controller.handleShuffle,
        onToggleEqualizer: setIsEqualizerVisible
    }, track);

    const controls: AudioPlayerControlsContextType = {
        onHandleSeek: controller.handleSeek,
        onHandleShuffle:  controller.handleShuffle,
        onHandleRewind:  controller.handleRewind,
        onHandleSkipNext: controller.handleSkipNext,
        onHandleSkipPrev: controller.handleSkipPrev,
        onHandleTogglePlay: controller.handleTogglePlay,
        onHandleFastForward:  controller.handleFastForward,
        onHandleToggleMute: controller.handleToggleMute,
        onHandleVolumeChange: controller.handleVolumeChange,
        onCycleRepeatMode: controller.cycleRepeatMode,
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
