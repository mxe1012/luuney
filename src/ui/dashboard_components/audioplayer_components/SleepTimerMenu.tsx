import { useEffect, useRef, useState } from "react";

import type { SleepTimerMenuProps } from "../../../utils/types/prop_types";
import { useAudioPlayerControls } from "../../../hooks/AudioPlayerControlsContext";
import { useSnackbar } from "../../../hooks/SnackbarContext";

const SLEEP_TIMER_MINUTES = [15, 30, 45, 60];

// the moon button and its menu for starting or turning off the sleep timer
export default function SleepTimerMenu({ isSleepTimerEnabled, sleepEndsAt }: SleepTimerMenuProps) {

    const { onSetSleepTimer } = useAudioPlayerControls();

    const [isMenuVisible, setIsMenuVisible] = useState(false);
    const [minutesLeft, setMinutesLeft] = useState(0);

    // wraps the moon button too, so clicking it while the menu is open closes the menu instead of reopening it
    const wrapperRef = useRef<HTMLDivElement>(null);

    const { showSnackbar } = useSnackbar();

    // the minutes left are worked out when the menu opens, since reading the clock while rendering isn't allowed
    function handleToggleMenu() {
        setMinutesLeft(Math.max(1, Math.ceil((sleepEndsAt - Date.now()) / 60000)));
        setIsMenuVisible(!isMenuVisible);
    }

    function handleSleepTimer(minutes: number | null) {
        showSnackbar(`Sleep timer: ${minutes}`)

        onSetSleepTimer(minutes);
        setIsMenuVisible(false);
    }

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (!wrapperRef.current?.contains(e.target as Node)) {
                setIsMenuVisible(false);
            }
        }
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [])

    return (
        <div ref={wrapperRef} className="PopupMenuWrapper">
            <button className="ActionBtn" onClick={handleToggleMenu} aria-label="sleep timer">
                <img src={isSleepTimerEnabled ? "/assets/audio_player_icons/moon-filled.svg" : "/assets/audio_player_icons/moon.svg"} alt="sleep timer" />
            </button>
            <div className={isMenuVisible ? "GlassPanel PopupMenu" : "GlassPanel PopupMenu hidden"}>
                {isSleepTimerEnabled &&
                    <p className="NoMargin CreamColor CenterText">
                        Stops in {minutesLeft} min
                    </p>
                }
                {SLEEP_TIMER_MINUTES.map((minutes) => (
                    <button key={minutes} className="PopupMenuItem" onClick={() => handleSleepTimer(minutes)}>
                        {minutes} minutes
                    </button>
                ))}
                {isSleepTimerEnabled &&
                    <button className="PopupMenuItem" onClick={() => handleSleepTimer(null)}>
                        Turn Off
                    </button>
                }
            </div>
        </div>
    )
}
