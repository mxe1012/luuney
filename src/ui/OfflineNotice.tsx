import { useEffect } from "react";
import { useSnackbar } from "../hooks/SnackbarContext";
import { isOnline } from "../utils/helpers";

export default function OfflineNotice() {
    const { showSnackbar, hideSnackbar } = useSnackbar();

    useEffect(() => {
        const notify = () => {
            showSnackbar("You are offline!\nConnect to a network.", undefined, { isPersist: true });
        }

        const backOnline = () => {
            hideSnackbar();
        }

        if (!isOnline()) notify(); else backOnline();

        window.addEventListener("offline", notify);
        window.addEventListener("online", backOnline)
        return () => {
            window.removeEventListener("offline", notify);
            window.removeEventListener("online", backOnline)
        }
    }, [showSnackbar, hideSnackbar]);

    return null;
}
