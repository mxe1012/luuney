const BASE_URL = `https://api.audius.co/v1`;

export async function fetchTrackById(id: number) {

    try {
       const result = await fetch(`${BASE_URL}/tracks/${id}`) 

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

export async function fetchQueryable(endpoint: "tracks" | "users", query: string, genreFilter="", sortMethod="") {

    const encodedQuery = encodeURIComponent(query);

    // left out when empty, as an empty genre would only find artists or tracks with no genre
    const genreParam = genreFilter ? `&genre=${encodeURIComponent(genreFilter)}` : "";
    const sortParam = sortMethod ? `&sort_method=${encodeURIComponent(sortMethod)}` : "";

    try {
        const result = await fetch(`${BASE_URL}/${endpoint}/search?limit=1000&query=${encodedQuery}${genreParam}${sortParam}`)

        if(result.ok) {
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

export async function fetchTrackFeed(endpoint: "trending" | "latest", genreFilter="", timeFilter="") {

    const encodedGenreFilter = encodeURIComponent(genreFilter);

    const timeParam = timeFilter ? `&time=${encodeURIComponent(timeFilter)}` : "";

    try {
        const result = await fetch(`${BASE_URL}/tracks/${endpoint}?genre=${encodedGenreFilter}${timeParam}`);

        if(result.ok) {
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

export async function fetchUserTracks(fetchBy: "user_id" | "user_handle", key: number | string) {

    const url  = fetchBy === "user_id" 
        ? `${BASE_URL}/users/${Number(key)}/tracks?limit=100`
        : `${BASE_URL}/users/handle/${encodeURIComponent(String(key))}/tracks?limit=100`;

    try {
        const result = await fetch(url);

        if(result.ok) {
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

export async function fetchTopArtists() {

    try {
        const result = await fetch(`${BASE_URL}/users/top`);

        if (result.ok) {
            const data = await result.json();
            return data;
        }

        throw new Error(`Failed with code ${result.status}`);

    }
    catch(e) {
        console.error(e);
        throw e;
    }
}
