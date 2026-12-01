export default function DataPane() {

    function handleClearAllData() {
        if (!window.confirm("Clear all data? Your favorites, recents and playlists will be lost.")) return;
        localStorage.clear();
        location.reload();
    }

    function handleClearCurrentTrackData() {
        localStorage.removeItem("current_track");
        localStorage.removeItem("current_track_index");
        localStorage.removeItem("current_track_time");
        location.reload();
    }

    function handleClearQueueData() {
        localStorage.removeItem("track_queue");
        localStorage.removeItem("shuffle_track_queue");
        localStorage.removeItem("queue_source");
        location.reload();
    }

    return (
        <>
            <div className="RowCenter">
                <div className="GlassCard DataPane">
                    <div className="RowCenter DataPaneRow">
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
                </div>
            </div>
        </>
    )
}
