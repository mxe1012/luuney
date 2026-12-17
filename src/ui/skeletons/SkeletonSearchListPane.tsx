import type { SkeletonProps } from "../../utils/types/prop_types";

export default function SkeletonSearchListPane({children, isLoaded}: SkeletonProps) {
    
    if(!isLoaded) {
        return (
            <>
                <ul className="ScrollList">
                    {Array.from({length: 4}, (_, i) => (
                        <li className="ScrollListItem" key={i}>
                            <div className="skeleton skeleton-search-list-button"></div>
                        </li>
                    ))}
                </ul>
            </>
        )
    }
    return <>{children}</>;
}
