import type { ChildrenProps, MiniIconProps } from "../types/prop_types";

export function MainPane({children}: ChildrenProps) {
    return <>{children}</>;
}

export function MiniIcon({src, size=24, alt}: MiniIconProps) {
    return <img src={src} width={size} height={size} alt={alt}/>
}

export function PlaylistControllerButtonMiniContainer({children}: ChildrenProps) {
    return (
        <div className="RowStart">
            {children}
        </div>
    )
}

export function ExtraListContainer({children}: ChildrenProps) {
    return (
        <div className="RowCenter">
            <div className="GlassCard ExtraListPane">
                {children}
            </div>
        </div>
    )
}