const BASE_URL = `https://api.audius.co/v1`;

async function apiFetch(url: string) {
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
    return apiFetch(`${BASE_URL}/tracks/${id}`);
}

export async function fetchQueryable(endpoint: "tracks" | "users", query: string, genreFilter="", sortMethod="") {

    const encodedQuery = encodeURIComponent(query);

    // left out when empty, as an empty genre would only find artists or tracks with no genre
    const genreParam = genreFilter ? `&genre=${encodeURIComponent(genreFilter)}` : "";
    const sortParam = sortMethod ? `&sort_method=${encodeURIComponent(sortMethod)}` : "";

    return apiFetch(`${BASE_URL}/${endpoint}/search?limit=1000&query=${encodedQuery}${genreParam}${sortParam}`);
}

export async function fetchTrackFeed(endpoint: "trending" | "latest", genreFilter="", timeFilter="") {

    const encodedGenreFilter = encodeURIComponent(genreFilter);

    const timeParam = timeFilter ? `&time=${encodeURIComponent(timeFilter)}` : "";

    return apiFetch(`${BASE_URL}/tracks/${endpoint}?genre=${encodedGenreFilter}${timeParam}`);
}

export async function fetchUserTracks(fetchBy: "user_id" | "user_handle", key: number | string) {

    const url  = fetchBy === "user_id" 
        ? `${BASE_URL}/users/${Number(key)}/tracks?limit=100`
        : `${BASE_URL}/users/handle/${encodeURIComponent(String(key))}/tracks?limit=100`;

    return apiFetch(url);
}

export async function fetchTopArtists() {
    return apiFetch(`${BASE_URL}/users/top`);
}
