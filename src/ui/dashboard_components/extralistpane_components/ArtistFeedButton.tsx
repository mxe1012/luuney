import { useSearchPane } from "../../../hooks/SearchContext";
import type { ArtistFeedButtonProps } from "../../../types/prop_types";
import { coverThemeSwap } from "../../../utils/helpers";
import CoverImage from "../../CoverImage";

export default function ArtistFeedButton({artist}: ArtistFeedButtonProps) {

    const { onHandlePlayArtist } = useSearchPane();

    return (
        <button className="CardButton ExtraListPaneButton" 
            onClick={() => onHandlePlayArtist(artist)}>
            <div className="ExtraItem">
                <div className="RowCenter ListCover"> 
                    <CoverImage 
                    styles={{borderRadius: '100%'}} 
                    src={artist.profile_picture} 
                    placeholderSrc={`/assets/covers/${coverThemeSwap()}/placeholder-cover-person.svg`}  
                    size={128}/>
                </div>
                <div className="ListText">
                    <h4>{artist.name}</h4>
                    <div className="RowBetween">
                        <h5>{artist.handle}</h5>
                        <h6 className="NoMargin"> 
                            {artist.track_count + " "} 
                            {artist.track_count === 1 ? "track" : "tracks"}
                        </h6>
                    </div>
                </div>
            </div>
        </button>
    )
}