import { useLibrary } from "../../../hooks/LibraryContext";
import type { TrackFeedButtonProps } from "../../../types/prop_types";
import { formatTime } from "../../../utils/helpers";
import CoverImage from "../../CoverImage";

export default function TrackFeedButton({track, index, list}: TrackFeedButtonProps) {

    const { onHandleFetch, onIsPlaying, onSetTrackQueue, onSetCurrentTrackIndex } = useLibrary();

    return (
        <button className="CardButton ExtraListPaneButton" 
            onClick={() => {
                onHandleFetch(track.track_id)
                onIsPlaying(false)
                onSetCurrentTrackIndex(index)
                onSetTrackQueue([...list]);
            }}>
            <div className="ExtraItem">
                <div className="RowCenter ListCover"> 
                    <CoverImage styles={{borderRadius: '10px'}} src={track.artwork} size={128}/>
                </div>
                <div className="ListText">
                    <h4>{track.title}</h4>
                    <div className="RowBetween">
                        <h5>{track.handle}</h5>
                        <h6 className="NoMargin">
                            <time>{formatTime(track.duration)}</time>
                        </h6>
                    </div>
                </div>
            </div>
        </button>
    )
}
