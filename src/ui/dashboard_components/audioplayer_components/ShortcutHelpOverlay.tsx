import type { ShortcutOverlayProps } from "../../../utils/types/prop_types";

export default function ShortcutHelpOverlay({isShortcutOverlayVisible}: ShortcutOverlayProps) {
    
    return (
        <>
            <div className={isShortcutOverlayVisible ? "GlassCard NoBg ShortcutOverlay" : "GlassCard NoBg ShortcutOverlay hidden"}>
                <div className="ColumnCenter">
                    <div>
                        <h3>Keyboard Shortcuts</h3>
                    </div>
                    <div>
                        <p className="CreamColor">
                            Space - Play/Pause <br />
                            ← / → - Seek 10 Seconds <br />
                            M - Mute/Unmute <br />
                            Minus Key - Volume Down <br />
                            Plus Key {"(or = )"} - Volume Up <br />
                            P - Previous Track <br />
                            N - Next Track <br />
                            F - Favorite/Unfavorite Track <br />
                            Q - Toggle Queue <br />
                            R - Cycle Repeat Modes <br />
                            S - Toggle Shuffle <br />
                            E - Toggle Equalizer <br />
                            1 to 5 - Play a Track in the Queue <br />
                            ? {"(or / )"} - Toggle Shortcut Help <br />
                        </p>
                    </div>
                </div>
            </div>
        </>
    )
}