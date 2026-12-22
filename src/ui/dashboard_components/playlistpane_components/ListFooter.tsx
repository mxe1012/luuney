import type { ListFooterProps } from "../../../types/prop_types";

import PaginationController from "../../PaginationController";
import PlayAllButton from "./PlayAllButton";

// the row under a playlist pane list: its pages on the left, Play All (for track lists) and Clear on the right
export default function ListFooter({pagination, visible, itemCount, playAllList, source, onClearList}: ListFooterProps) {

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
                    onClick={() => onClearList(source)}>
                    Clear
                </button>
            </div>
        </div>
    )
}
