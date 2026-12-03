import { useState } from "react";

import type { CoverImageProps } from "../utils/types";
import { CoverThemeSwap, themedCover } from "../utils/helpers";

export default function CoverImage({ styles, src, size, placeholderSrc = `/assets/covers/${CoverThemeSwap()}/placeholder-cover-track.svg` }: CoverImageProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);

    const showPlaceholder = !src || failedSrc === src;

    return (
        <img
            style={styles}
            src={showPlaceholder ? placeholderSrc : themedCover(src)}
            width={size}
            height={size}
            alt=""
            onError={() => setFailedSrc(src ?? null)}
        />
    );
}
