import { useRef } from "react";
import { useSnackbar } from "../hooks/SnackbarContext";

export default function DataPane() {

    const fileInputRef = useRef<HTMLInputElement>(null);

    const { showSnackbar } = useSnackbar();

    function handleClearAllData() {
        if (!window.confirm("Clear all data? Your favorites, recents and playlists will be lost.")) return;
        localStorage.clear();
        location.reload();
    }

    function getQueueSource(): string | null {
        try {
            return JSON.parse(localStorage.getItem("queue_source") ?? "null");
        }
        catch {
            return null;
        }
    }

    function removeQueue() {
        localStorage.removeItem("track_queue");
        localStorage.removeItem("shuffle_track_queue");
        localStorage.removeItem("queue_source");
    }

    // a queue started from a cleared list is cleared with it, like the list's own clear button does
    function handleClearRecents() {
        if (!window.confirm("Clear recents? Your recents will be lost unless you export your data.")) return;
        localStorage.removeItem("recent_tracks");
        if (getQueueSource() === "recents") removeQueue();
        location.reload();
    }

    function handleClearFavorites() {
        if (!window.confirm("Clear favorites? Your favorites will be lost unless you export your data.")) return;
        localStorage.removeItem("favorite_tracks");
        if (getQueueSource() === "favorites") removeQueue();
        location.reload();
    }

    function handleClearPlaylists() {
        if (!window.confirm("Clear playlists? Your playlists will be lost unless you export your data.")) return;
        localStorage.removeItem("user_playlists");
        // any source other than recents or favorites is a playlist id
        const source = getQueueSource();
        if (source !== null && source !== "recents" && source !== "favorites") removeQueue();
        location.reload();
    }

    function handleClearCurrentTrackData() {
        localStorage.removeItem("current_track");
        localStorage.removeItem("current_track_index");
        localStorage.removeItem("current_track_time");
        location.reload();
    }

    function handleClearQueueData() {
        removeQueue();
        location.reload();
    }

    // every key is saved as the string localStorage holds, so an import puts back exactly what was exported
    function handleExportData() {
        const data = Object.fromEntries(Object.keys(localStorage).map(key => [key, localStorage.getItem(key)]));
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");
        link.href = url;
        link.download = "luuney-data.json";
        link.click();
        URL.revokeObjectURL(url);

        showSnackbar("Data exported!");
    }

    async function handleImportData(file?: File) {
        if (!file) return;

        try {
            const data = JSON.parse(await file.text());
            const isValid = typeof data === "object" && data !== null && !Array.isArray(data)
                && Object.values(data).every(value => typeof value === "string");

            if (!isValid) throw new Error("Not a Luuney export");
            if (!window.confirm("Import this file? Your current data will be replaced.")) return;

            localStorage.clear();
            Object.entries<string>(data).forEach(([key, value]) => localStorage.setItem(key, value));
            location.reload();
        }
        catch (e) {
            console.error(e);
            showSnackbar("That file isn't a valid Luuney export.");
        }
    }

    return (
        <>
            <div className="RowCenter">
                <div className="GlassCard DataPane">
                    <div className="RowCenter DataPaneRow">
                        <div className="ColumnCenter DataPaneColumn">
                            <button className="PlaylistPaneControllerButton" onClick={handleExportData}>
                                Export Data
                            </button>
                            <button className="PlaylistPaneControllerButton" onClick={() => fileInputRef.current?.click()}>
                                Import Data
                            </button>
                            <input ref={fileInputRef} type="file" accept="application/json,.json" hidden
                                onChange={(e) => { handleImportData(e.target.files?.[0]); e.target.value = ""; }}
                            />
                        </div>
                        <div className="ColumnCenter DataPaneColumn">
                            <button className="PlaylistPaneControllerButton" onClick={handleClearAllData}>
                                Clear All Data
                            </button>
                            <button className="PlaylistPaneControllerButton" onClick={handleClearCurrentTrackData}>
                                Clear Current Track Data
                            </button>
                            <button className="PlaylistPaneControllerButton" onClick={handleClearQueueData}>
                                Clear Queue Data
                            </button>
                        </div>
                        <div className="ColumnCenter DataPaneColumn">
                            <button className="PlaylistPaneControllerButton" onClick={handleClearRecents}>
                                Clear Recents
                            </button>
                            <button className="PlaylistPaneControllerButton" onClick={handleClearFavorites}>
                                Clear Favorites
                            </button>
                            <button className="PlaylistPaneControllerButton" onClick={handleClearPlaylists}>
                                Clear Playlists
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
