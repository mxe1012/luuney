import { useEffect } from "react";

import { useLocalStorage } from "./useLocalStorage";
import { STORAGE_KEYS } from "../utils/storage";

export type Theme = "dusk" | "dawn";

// the browser's toolbar color for each theme, matching the darkest color of its background
const THEME_COLORS: Record<Theme, string> = {
    dusk: "#241637",
    dawn: "#4a1c30",
};

// the theme is set on <html> as data-theme, which the palette in styles.css switches on
export function useTheme() {

    const [theme, setTheme] = useLocalStorage<Theme>(STORAGE_KEYS.userTheme, "dusk", {sync: true});

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLORS[theme] ?? THEME_COLORS.dusk);
    }, [theme]);

    return [theme, setTheme] as const;
}
