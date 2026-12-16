import { STORAGE_KEYS } from "./storage";

// the equalizer's bands in Hz, from deep bass to air
export const EQ_BANDS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_FLAT = EQ_BANDS.map(() => 0);
export const EQ_MAX_GAIN = 12; // dB either way

interface AudioGraph {
    context: AudioContext;
    analyser: AnalyserNode;
    filters: BiquadFilterNode[];
}

// An <audio> element can only be connected to Web Audio once, so the graph is
// cached per element and shared by the visualizer and the equalizer. This also
// keeps StrictMode's double effects from breaking it.
const graphs = new WeakMap<HTMLAudioElement, AudioGraph>();

// the saved gains, so the equalizer still applies after a reload when it hasn't been opened yet
function readSavedGains(): number[] {
    try {
        const gains = JSON.parse(localStorage.getItem(STORAGE_KEYS.equalizerGains) ?? "null");
        return Array.isArray(gains) && gains.length === EQ_BANDS.length ? gains : EQ_FLAT;
    }
    catch {
        return EQ_FLAT;
    }
}

export function hasGraph(audio: HTMLAudioElement) {
    return graphs.has(audio);
}

export function getGraph(audio: HTMLAudioElement) {
    let graph = graphs.get(audio);

    if (!graph) {
        const context = new AudioContext();
        const source = context.createMediaElementSource(audio);
        const analyser = context.createAnalyser();
        const savedGains = readSavedGains();

        analyser.fftSize = 256; // 128 frequency bins
        analyser.smoothingTimeConstant = 0.8; // bars ease up and down instead of jumping

        const filters = EQ_BANDS.map((frequency, i) => {
            const filter = context.createBiquadFilter();
            filter.type = "peaking";
            filter.frequency.value = frequency;
            filter.Q.value = 1.4; // about one octave wide, so neighbouring bands blend
            filter.gain.value = savedGains[i];
            return filter;
        });

        // source -> each band in turn -> analyser -> speakers, so the visualizer shows what you hear
        let previous: AudioNode = source;
        for (const filter of filters) {
            previous.connect(filter);
            previous = filter;
        }
        previous.connect(analyser);
        analyser.connect(context.destination);

        graph = { context, analyser, filters };
        graphs.set(audio, graph);
    }

    return graph;
}
