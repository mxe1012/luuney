import type { ExtraActionsProps } from "../../../utils/types/prop_types";
import SleepTimerMenu from "./SleepTimerMenu";

export default function ExtraActions({
    isSleepTimerEnabled,
    sleepEndsAt,
    isEqualizerVisible,
    onHandleShortcutOverlayVisibility,
    onHandleEqualizerVisibility}: ExtraActionsProps) {

    return (
        <div className="GlassCard ExtraActions">
            <div className="RowCenter ActionButtonRow">
                <SleepTimerMenu isSleepTimerEnabled={isSleepTimerEnabled} sleepEndsAt={sleepEndsAt} />
                <button className="ActionBtn" onClick={onHandleShortcutOverlayVisibility} aria-label="keyboard shortcuts">
                    <img src={"/assets/audio_player_icons/keyboard.svg"} alt="keyboard shortcuts" />
                </button>
                <button className="ActionBtn" onClick={onHandleEqualizerVisibility} aria-label={isEqualizerVisible ? "show visualizer" : "show equalizer"}>
                    <img src={"/assets/audio_player_icons/equalizer.svg"} alt="equalizer" />
                </button>
            </div>
        </div>
    );
}
