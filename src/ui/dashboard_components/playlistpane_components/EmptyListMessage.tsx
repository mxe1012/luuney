import type { EmptyListMessageProps } from "../../../types/prop_types";

export default function EmptyListMessage({listName, extraMessage=""}: EmptyListMessageProps) {
    return (
        <>
            <div className="ColumnCenter CenterText">
                <h2 className="CreamColor">No {listName} found!</h2>
                <p className="MutedLavenderColor">{extraMessage}</p>
            </div>
        </>
    )
}