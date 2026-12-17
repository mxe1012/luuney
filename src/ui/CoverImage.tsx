import { useState } from "react";

import type { CoverImageProps } from "../utils/types/prop_types";
import { coverThemeSwap, themedCover } from "../utils/helpers";

export default function CoverImage({ styles, src, size, placeholderSrc = `/assets/covers/${coverThemeSwap()}/placeholder-cover-track.svg` }: CoverImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

    const showPlaceholder = !src || failedSrc === src;

    const shownSrc = showPlaceholder ? placeholderSrc : themedCover(src);
    const isLoading = loadedSrc !== shownSrc;

    return (
        <>
            {isLoading && <div className="skeleton" style={{ ...styles, width: size, height: size }} />}
            <img
                style={isLoading ? { ...styles, display: "none" } : styles}
                src={shownSrc}
                width={size}
                height={size}
                alt=""
                onLoad={() => setLoadedSrc(shownSrc)}
                onError={() => setFailedSrc(src ?? null)}
            />
        </>
    );
}
