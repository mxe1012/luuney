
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

export async function fetchTrackByQuery(query: string) {

    const encodedQuery = encodeURIComponent(query);

    try {
        const result = await fetch(`https://api.audius.co/v1/tracks/search?limit=1000&query=${encodedQuery}`);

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

export async function fetchUsers(query: string) {

    const encodedQuery = encodeURIComponent(query);

    try {
        const result = await fetch(`https://api.audius.co/v1/users/search?limit=1000&query=${encodedQuery}`)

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
