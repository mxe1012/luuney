import { useEffect, useState } from "react";

// self-contained scroll listener for the window's scroll position. so far, only AudioPlayer uses it
export default function useScrolled(threshold: number) {

    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
    
        const handleScroll = () => {
            const scrollTop = document.body.scrollTop || document.documentElement.scrollTop;
            setIsScrolled(scrollTop > threshold);
        }
        
        window.addEventListener("scroll", handleScroll)
        return () => window.removeEventListener("scroll", handleScroll)
    
    }, [threshold])

    return { isScrolled };
}
