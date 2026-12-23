import { createContext, useState, useRef, useContext, useCallback, useEffect } from "react";

import type { ChildrenProps } from "../types/prop_types";
import type { SnackbarContextType, SnackbarOptions } from "../types/context_types";

const SnackbarContext = createContext<SnackbarContextType | undefined>(undefined);

export default function SnackbarProvider({ children }: ChildrenProps) {
    const [notice, setNotice] = useState("");
    const [visible, setVisible] = useState(false);
    const [undo, setUndo] = useState<(() => void) | undefined>(undefined);

    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showSnackbar = useCallback((message: string, { duration = 2000, isPersist = false, onUndo }: SnackbarOptions = {}) => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        setNotice(message);
        setVisible(true);

        if(!isPersist) {
            timeoutRef.current = setTimeout(() => {
                setVisible(false);
            }, duration);
        }

        // set on every message, so the button goes away once another message replaces it;
        // wrapped in a function, since useState would call onUndo itself
        setUndo(() => onUndo);
    }, [])

    const hideSnackbar = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        setVisible(false);
    }, [])

    useEffect(() => {
        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [])

    return (
        <SnackbarContext.Provider value={{ showSnackbar, hideSnackbar }}>
            {children}
            <div id="snackbar" className={visible ? "GlassPanel show" : "GlassPanel"}>
                {notice}
                {undo && <button className="UndoButton" onClick={() => { hideSnackbar(); undo(); }}>Undo</button>}
            </div>
        </SnackbarContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSnackbar() {
    const context = useContext(SnackbarContext);
    if (!context) {
        throw new Error("useSnackbar must be used within a SnackbarProvider");
    }
    return context;
}
