import { useRef, useState } from "react";
import type { SleepTimerParams } from "../types/object_types";
import { useSnackbar } from "./SnackbarContext";

const SLEEP_FADE_MS = 20000; // the sleep timer fades the volume out over its last 20 seconds

// the sleep timer, which pauses playback once it runs out and fades the volume out before then
export default function useSleepTimer(params: SleepTimerParams) {

    const { showSnackbar } = useSnackbar();

    const audioRef = params.audioRef;

    const [isSleepTimerEnabled, setIsSleepTimerEnabled] = useState(false);
    const [sleepEndsAt, setSleepEndsAt] = useState(Date.now);

    // the volume from before the sleep timer's fade started, so it can be put back
    const fadeVolumeRef = useRef<number | null>(null);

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
        params.onIsPlaying(true);

        if (isSleepTimerEnabled && Date.now() >= sleepEndsAt) {
            restoreFadedVolume();
            setIsSleepTimerEnabled(false);
        }
    }

    return {
        isSleepTimerEnabled,
        sleepEndsAt,
        handleSetSleepTimer,
        checkSleepTimer,
        handlePlay,
    }
}
