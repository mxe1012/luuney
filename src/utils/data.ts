import type { ApiArtist, ApiTrack } from "../types/object_types";

const BASE_URL = `https://api.audius.co/v1`;

async function apiFetch<T>(url: string): Promise<{ data: T }> {
    try {
       const result = await fetch(url); 

        if(result.ok){
            const data = await result.json();
            return data;
        }

        throw new Error(`Failed with code ${result.status}`)

    }
    catch(e) {
        console.error(e);
        throw e;
    }
}

export async function fetchTrackById(id: number) {
    return apiFetch<ApiTrack>(`${BASE_URL}/tracks/${id}`);
}

export async function fetchUserTracksByID(id: number) {
    return apiFetch<ApiTrack[]>(`${BASE_URL}/users/${id}/tracks?limit=100`);
}

export async function fetchUserTracksByHandle(handle: string) {
    return apiFetch<ApiTrack[]>(`${BASE_URL}/users/handle/${encodeURIComponent(handle)}/tracks?limit=100`);
}

export async function fetchTopArtists() {
    return apiFetch<ApiArtist[]>(`${BASE_URL}/users/top`);
}

export async function fetchQueryable<T>(endpoint: "tracks" | "users", query: string, genreFilter="", sortMethod="") {

    const encodedQuery = encodeURIComponent(query);

    // left out when empty, as an empty genre would only find artists or tracks with no genre
    const genreParam = genreFilter ? `&genre=${encodeURIComponent(genreFilter)}` : "";
    const sortParam = sortMethod ? `&sort_method=${encodeURIComponent(sortMethod)}` : "";

    return apiFetch<T[]>(`${BASE_URL}/${endpoint}/search?limit=1000&query=${encodedQuery}${genreParam}${sortParam}`);
}

export async function fetchTrackFeed(endpoint: "trending" | "latest", genreFilter="", timeFilter="") {

    const encodedGenreFilter = encodeURIComponent(genreFilter);

    const timeParam = timeFilter ? `&time=${encodeURIComponent(timeFilter)}` : "";

    return apiFetch<ApiTrack[]>(`${BASE_URL}/tracks/${endpoint}?genre=${encodedGenreFilter}${timeParam}`);
}
