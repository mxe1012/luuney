import { createContext, useState, useRef, useContext, useCallback } from "react";

import type { ChildrenProps } from "../types/prop_types";
import type { SnackbarContextType } from "../types/context_types";

const SnackbarContext = createContext<SnackbarContextType | undefined>(undefined);

export default function SnackbarProvider({ children }: ChildrenProps) {
    const [notice, setNotice] = useState("");
    const [visible, setVisible] = useState(false);
    const [isUndo, setIsUndo] = useState(false);

    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showSnackbar = useCallback((message: string, duration = 2000, isPersist = false, undo = false) => {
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

        if(undo) {
            setIsUndo(true);
        }
    }, [])

    const hideSnackbar = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }

        setVisible(false);
    }, [])

    return (
        <SnackbarContext.Provider value={{ showSnackbar, hideSnackbar }}>
            {children}
            <div id="snackbar" className={visible ? "GlassPanel show" : "GlassPanel"}>
                {notice}
                {isUndo && <><br/><button className="UndoButton">Undo</button></>}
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
