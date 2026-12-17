import { useEffect, type ChangeEvent } from "react";

import type { EqualizerProps } from "../../../utils/types/prop_types";
import { EQ_BANDS, EQ_FLAT, EQ_MAX_GAIN, getGraph, hasGraph } from "../../../utils/audioGraph";
import { useLocalStorage } from "../../../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../../../utils/storage";

// 1000 -> "1k", so every label fits under its bar
function formatBand(frequency: number) {
    return frequency >= 1000 ? `${frequency / 1000}k` : `${frequency}`;
}

export default function Equalizer({ audioRef, isPlaying }: EqualizerProps) {
    const [gains, setGains] = useLocalStorage<number[]>(STORAGE_KEYS.equalizerGains, EQ_FLAT);

    useEffect(() => {
        const audio = audioRef.current;
        // Only connect once playback has started, like the visualizer: a context made
        // before the user has clicked play starts suspended and would silence the audio.
        if (!audio || (!isPlaying && !hasGraph(audio))) return;

        const { context, filters } = getGraph(audio);
        context.resume();

        // glide to the new gain over a few milliseconds, so dragging a bar doesn't crackle
        filters.forEach((filter, i) => filter.gain.setTargetAtTime(gains[i], context.currentTime, 0.02));
    }, [audioRef, gains, isPlaying]);

    function handleBandChange(index: number, e: ChangeEvent<HTMLInputElement>) {
        const gain = Number(e.target.value);
        setGains((prev) => prev.map((value, i) => (i === index ? gain : value)));
    }

    return (
        <div className="GlassCard AudioPlayerExtra Equalizer">
            {EQ_BANDS.map((frequency, i) => (
                <label className="EqualizerBand" key={frequency}>
                    <input
                        className="progress-slider EqualizerSlider"
                        style={{ "--progress": `${((gains[i] + EQ_MAX_GAIN) / (EQ_MAX_GAIN * 2)) * 100}%` } as React.CSSProperties}
                        type="range"
                        min={-EQ_MAX_GAIN}
                        max={EQ_MAX_GAIN}
                        step={1}
                        value={gains[i]}
                        onChange={(e) => handleBandChange(i, e)}
                        aria-label={`${formatBand(frequency)}Hz`} />
                    <span className="MutedLavenderColor">{formatBand(frequency)}</span>
                </label>
            ))}
        </div>
    );
}
