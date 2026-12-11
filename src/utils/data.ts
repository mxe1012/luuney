
export async function fetchTrackById(id: number) {

    try {
       const result = await fetch(`https://api.audius.co/v1/tracks/${id}`) 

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

export async function fetchTrackByQuery(query: string, genreFilter="", sortMethod="") {

    const encodedQuery = encodeURIComponent(query);

    // left out when empty: unlike trending and latest, search treats an empty genre as "no genre" instead of any genre
    const genreParam = genreFilter ? `&genre=${encodeURIComponent(genreFilter)}` : "";
    const sortParam = sortMethod ? `&sort_method=${encodeURIComponent(sortMethod)}` : "";

    try {
        const result = await fetch(`https://api.audius.co/v1/tracks/search?limit=1000&query=${encodedQuery}${genreParam}${sortParam}`);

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

export async function fetchArtistsByQuery(query: string, genreFilter="", sortMethod="") {

    const encodedQuery = encodeURIComponent(query);

    // left out when empty, as in fetchTrackByQuery: an empty genre would only find artists with no genre
    const genreParam = genreFilter ? `&genre=${encodeURIComponent(genreFilter)}` : "";
    const sortParam = sortMethod ? `&sort_method=${encodeURIComponent(sortMethod)}` : "";

    try {
        const result = await fetch(`https://api.audius.co/v1/users/search?limit=1000&query=${encodedQuery}${genreParam}${sortParam}`)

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

export async function fetchTrackTrending(timeFilter="week", genreFilter="") {

    const encodedGenreFilter = encodeURIComponent(genreFilter);

    try {
        const result = await fetch(`https://api.audius.co/v1/tracks/trending?genre=${encodedGenreFilter}&time=${timeFilter}`);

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

export async function fetchTrackLatest(genreFilter="") {

    const encodedGenreFilter = encodeURIComponent(genreFilter);
    
    try {
        const result = await fetch(`https://api.audius.co/v1/tracks/latest?genre=${encodedGenreFilter}`);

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

export async function fetchTracksByUserId(id: number) {

    try {
        const result = await fetch(`https://api.audius.co/v1/users/${id}/tracks?limit=100`) 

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

export async function fetchTracksByUserHandle(handle: string) {

    try {
        const result = await fetch(`https://api.audius.co/v1/users/handle/${handle}/tracks?limit=100`)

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
        const result = await fetch(`https://api.audius.co/v1/users/top`);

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
