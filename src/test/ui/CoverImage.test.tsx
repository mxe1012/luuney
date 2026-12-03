// @vitest-environment jsdom
import { render, cleanup, fireEvent } from "@testing-library/react";
import { describe, it, expect, afterEach } from "vitest";
import CoverImage from "../../ui/CoverImage";

const PLACEHOLDER = "/assets/covers/dusk/placeholder-cover-track.svg";
const ARTIST_PLACEHOLDER = "/assets/covers/dusk/placeholder-cover-person.svg";

function getImg(container: HTMLElement) {
    const img = container.querySelector("img");
    if (!img) throw new Error("img not rendered");
    return img;
}

describe("CoverImage", () => {
    afterEach(() => {
        cleanup();
    });

    it("renders the given src at the given size", () => {
        const { container } = render(<CoverImage src="https://example.com/a.jpg" size={64} />);
        const img = getImg(container);

        expect(img.getAttribute("src")).toBe("https://example.com/a.jpg");
        expect(img.getAttribute("width")).toBe("64");
        expect(img.getAttribute("height")).toBe("64");
        expect(img.getAttribute("alt")).toBe("");
    });

    it("applies inline styles", () => {
        const { container } = render(<CoverImage src="a.jpg" size={10} styles={{ borderRadius: "10px" }} />);

        expect(getImg(container).style.borderRadius).toBe("10px");
    });

    it("shows a saved Dusk placeholder as the Dawn one when the theme is Dawn", () => {
        localStorage.setItem("user_theme", JSON.stringify("dawn"));
        const { container } = render(<CoverImage src={PLACEHOLDER} size={64} />);

        expect(getImg(container).getAttribute("src")).toBe("/assets/covers/dawn/placeholder-cover-track.svg");
        localStorage.clear();
    });

    it("shows the placeholder when no src is given", () => {
        const { container } = render(<CoverImage size={64} />);

        expect(getImg(container).getAttribute("src")).toBe(PLACEHOLDER);
    });

    it("shows the placeholder for an empty src", () => {
        const { container } = render(<CoverImage src="" size={64} />);

        expect(getImg(container).getAttribute("src")).toBe(PLACEHOLDER);
    });

    it("falls back to the placeholder when the image fails to load", () => {
        const { container } = render(<CoverImage src="https://example.com/broken.jpg" size={64} />);

        fireEvent.error(getImg(container));

        expect(getImg(container).getAttribute("src")).toBe(PLACEHOLDER);
    });

    it("shows the given placeholder when no src is given", () => {
        const { container } = render(<CoverImage size={64} placeholderSrc={ARTIST_PLACEHOLDER} />);

        expect(getImg(container).getAttribute("src")).toBe(ARTIST_PLACEHOLDER);
    });

    it("falls back to the given placeholder when the image fails to load", () => {
        const { container } = render(
            <CoverImage src="https://example.com/broken.jpg" size={64} placeholderSrc={ARTIST_PLACEHOLDER} />
        );

        fireEvent.error(getImg(container));

        expect(getImg(container).getAttribute("src")).toBe(ARTIST_PLACEHOLDER);
    });

    it("tries a new src again after a previous src failed", () => {
        const { container, rerender } = render(<CoverImage src="https://example.com/broken.jpg" size={64} />);
        fireEvent.error(getImg(container));

        rerender(<CoverImage src="https://example.com/good.jpg" size={64} />);

        expect(getImg(container).getAttribute("src")).toBe("https://example.com/good.jpg");
    });
});
