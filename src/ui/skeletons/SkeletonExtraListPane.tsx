import type { SkeletonProps } from "../../types/prop_types";
import { ExtraListContainer } from "../Containers";

export default function SkeletonExtraListPane({children, isLoaded}: SkeletonProps) {

    if(!isLoaded) {
        return (
            <ExtraListContainer>
                <h1><div className="skeleton skeleton-heading"></div></h1>
                <ul className="ExtraListItems">
                    {Array.from({length: 5}, (_, i) => (
                        <li key={i} className="ExtraListItems">
                            <div className="skeleton skeleton-button"></div>
                        </li>
                    ))}
                </ul>
            </ExtraListContainer>
        )
    }
    return <>{children}</>;
}
