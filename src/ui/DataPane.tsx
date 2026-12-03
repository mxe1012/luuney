import { useRef } from "react";
import { useSnackbar } from "../hooks/SnackbarContext";
import { useTheme } from "../hooks/useTheme";
import { clearAllData, clearQueue, clearCurrentTrack, clearRecents, clearFavorites, clearPlaylists, exportData, parseImport, importData } from "../utils/storage";

export default function DataPane() {

    const fileInputRef = useRef<HTMLInputElement>(null);

    const { showSnackbar } = useSnackbar();

    const [theme, setTheme] = useTheme();

    function handleToggleTheme() {
        const nextTheme = theme === "dawn" ? "dusk" : "dawn";

        setTheme(nextTheme);
        showSnackbar("Theme, " + nextTheme);
    }

    function handleClearAllData() {
        if (!window.confirm("Clear all data? Your favorites, recents and playlists will be lost.")) return;
        clearAllData();
        location.reload();
    }

    function handleClearRecents() {
        if (!window.confirm("Clear recents? Your recents will be lost unless you export your data.")) return;
        clearRecents();
        location.reload();
    }

    function handleClearFavorites() {
        if (!window.confirm("Clear favorites? Your favorites will be lost unless you export your data.")) return;
        clearFavorites();
        location.reload();
    }

    function handleClearPlaylists() {
        if (!window.confirm("Clear playlists? Your playlists will be lost unless you export your data.")) return;
        clearPlaylists();
        location.reload();
    }

    function handleClearCurrentTrackData() {
        if (!window.confirm("Clear current track data? The track data will be lost unless you export your data.")) return;
        clearCurrentTrack();
        location.reload();
    }

    function handleClearQueueData() {
        if (!window.confirm("Clear queue data? Queue data will be lost unless you export your data.")) return;
        clearQueue();
        location.reload();
    }

    function handleExportData() {
        const blob = new Blob([exportData()], { type: "application/json" });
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
            const data = parseImport(await file.text());
            if (!window.confirm("Import this file? Your current data will be replaced.")) return;

            importData(data);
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
                            <button className="PillButton Filled" onClick={handleExportData}>
                                Export Data
                            </button>
                            <button className="PillButton Filled" onClick={() => fileInputRef.current?.click()}>
                                Import Data
                            </button>
                            <input ref={fileInputRef} type="file" accept="application/json,.json" hidden
                                onChange={(e) => { handleImportData(e.target.files?.[0]); e.target.value = ""; }}
                            />
                            <button className="PillButton Filled" onClick={handleToggleTheme}>
                                Theme: {theme === "dawn" ? "Dawn" : "Dusk"}
                            </button>
                        </div>
                        <div className="ColumnCenter DataPaneColumn">
                            <button className="PillButton" onClick={handleClearAllData}>
                                Clear All Data
                            </button>
                            <button className="PillButton" onClick={handleClearCurrentTrackData}>
                                Clear Current Track Data
                            </button>
                            <button className="PillButton" onClick={handleClearQueueData}>
                                Clear Queue Data
                            </button>
                        </div>
                        <div className="ColumnCenter DataPaneColumn">
                            <button className="PillButton" onClick={handleClearRecents}>
                                Clear Recents
                            </button>
                            <button className="PillButton" onClick={handleClearFavorites}>
                                Clear Favorites
                            </button>
                            <button className="PillButton" onClick={handleClearPlaylists}>
                                Clear Playlists
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
