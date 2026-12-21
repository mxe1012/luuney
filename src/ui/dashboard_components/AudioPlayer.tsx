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
import useAudioData from "../../hooks/useAudioData";
import useSleepTimer from "../../hooks/useSleepTimer";

const SCROLL_THRESHOLD = 555; 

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

    const REPEAT_MODES = ["off", "one", "all"] as const;
    type RepeatMode = (typeof REPEAT_MODES)[number];

    const [repeatMode, setRepeatMode] = useLocalStorage<RepeatMode>(STORAGE_KEYS.repeatMode, "off");

    const progressTrack = duration > 0 ? (currentTime / duration) * 100 : 0;
    const progressVolume = (volume > 0 && !isMuted) ? volume * 100 : 0;

    // the tracks after the one playing, in the order they will play
    const upNext = (isShuffle ? shuffleTrackQueue : tracks).slice(currentTrackIndex + 1);

    // a saved queue is already in place on the first render, with its own shuffled order,
    // so it is only reshuffled once the queue actually changes
    const previousTracksRef = useRef(tracks);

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

    const sleepTimer = useSleepTimer({
        audioRef,
        onIsPlaying
    });

    const audioData = useAudioData({
        audioRef,
        track,
        currentTime,
        tracks,
        shuffleTrackQueue,
        currentTrackIndex,
        repeatMode,
        isShuffle,
        onHandleFetch,
        onIsPlaying,
        onSetCurrentTrackIndex,
        onSkipNext: controller.handleSkipNext,
        checkSleepTimer: sleepTimer.checkSleepTimer,
        setDuration,
        setCurrentTime,
        setVolume,
        setIsMuted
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

    function handleSeekTo(time: number) {
        const audio = audioRef.current;
        if (!audio) return;

        audio.currentTime = time;
        setCurrentTime(time);
    }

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

    // the element always starts at full volume, so the saved volume is applied to it once it mounts
    useEffect(() => {
        if (audioRef.current) audioRef.current.volume = volume;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useMediaSession(track, currentTime, duration, {
        onTogglePlay: controller.handleTogglePlay,
        onSkipNext: controller.handleSkipNext,
        onSkipPrev: controller.handleSkipPrev,
        onRewind: controller.handleRewind,
        onFastForward: controller.handleFastForward,
        onSeekTo: handleSeekTo,
    });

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
        onSetSleepTimer: sleepTimer.handleSetSleepTimer,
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
                onPlay={sleepTimer.handlePlay}
                onPlaying={audioData.handlePlaying}
                onPause={() => onIsPlaying(false)}
                onEnded={audioData.handleOnEnded}
                onLoadedData={audioData.handleLoadedMetadata}
                onTimeUpdate={audioData.handleTimeUpdate}
                onVolumeChange={audioData.handleElementVolumeChange} 
                onError={audioData.handleError}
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
                    isSleepTimerEnabled={sleepTimer.isSleepTimerEnabled}
                    sleepEndsAt={sleepTimer.sleepEndsAt}
                    isEqualizerVisible={isEqualizerVisible}
                    onHandleShortcutOverlayVisibility={handleShortcutOverlayVisibility}
                    onHandleEqualizerVisibility={handleEqualizerVisibility} />
            </AudioPlayerControlsContext>
            <UpNextList queue={upNext} isUpNextVisible={isUpNextVisible} onRemoveFromQueue={onRemoveFromQueue} onMoveInUpNext={onMoveInUpNext} onClearQueue={onClearQueue}/>
            <ShortcutHelpOverlay isShortcutOverlayVisible={isShortcutOverlayVisible} />
        </>
    )
}
