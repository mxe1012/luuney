import type { ListFooterProps } from "../../../types/prop_types";
import { useSnackbar } from "../../../hooks/SnackbarContext";

import PaginationController from "../../PaginationController";
import PlayAllButton from "./PlayAllButton";

// the row under a playlist pane list: its pages on the left, Play All (for track lists) and Clear on the right
export default function ListFooter({pagination, visible, itemCount, playAllList, clearMessage, onClear}: ListFooterProps) {

    const { showSnackbar } = useSnackbar();

    return (
        <div className="RowBetween">
            <div>
                <PaginationController className="Pagination" {...pagination} visible={visible} />
            </div>
            <div className="RowCenter ActionButtonRow">
                {playAllList && <PlayAllButton list={playAllList} visible={visible} />}
                <button
                    style={{
                        display: (visible && itemCount >= 1) ? "" : "none",
                    }}
                    className="PillButton"
                    onClick={() => {showSnackbar(clearMessage); onClear();}}>
                    Clear
                </button>
            </div>
        </div>
    )
}
