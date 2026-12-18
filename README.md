# Luuney

<img src="public/assets/logos/luuney-logo-horizontal.svg" alt="Logo of Luuney" width="300" height="200">

[![CI](https://github.com/mxe1012/luuney/actions/workflows/ci.yml/badge.svg)](https://github.com/mxe1012/luuney/actions/workflows/ci.yml)
[![Netlify Status](https://api.netlify.com/api/v1/badges/6ef88167-4408-4ba6-9535-7112b2195b98/deploy-status)](https://app.netlify.com/projects/luuney/deploys)

Luuney is a soft, dreamy music streaming app. Discover trending and new tracks and top artists, search for songs and artists, save favorites, and build your own playlists, all in a clean interface focused on listening.

Music is streamed from [Audius](https://audius.co), a free and open music platform. You don't need an account or an API key.

**Live site:** [luuney.netlify.app](https://luuney.netlify.app)

## Features

- **Discover**: browse trending tracks, top artists, and the latest uploads on Audius. Choosing an artist plays their tracks.
- **Search**: find tracks by title, or search for an artist and open their catalog. Results appear as you type.
- **Full audio player**: play/pause, seek, skip ±10 seconds, volume and mute, shuffle, and repeat (off / one / all).
- **Keyboard shortcuts**: <kbd>Space</kbd> plays and pauses, <kbd>N</kbd> / <kbd>P</kbd> skip to the next and previous track, <kbd>F</kbd> adds or removes the playing track from your favorites, <kbd>Q</kbd> shows and hides the queue, <kbd>R</kbd> cycles the repeat mode, <kbd>S</kbd> turns shuffle on and off, <kbd>E</kbd> switches between the visualizer and the equalizer, <kbd>1</kbd>–<kbd>5</kbd> play one of the next five tracks in the queue, <kbd>M</kbd> mutes, <kbd>+</kbd> / <kbd>-</kbd> change the volume, <kbd>←</kbd> / <kbd>→</kbd> skip back and forward 10 seconds, and <kbd>?</kbd> (or <kbd>/</kbd>) shows and hides a list of every shortcut, which the keyboard button under the player also opens. Shortcuts are ignored while you type in a text field.
- **Media keys**: your keyboard's media keys and your system's media controls play, pause, skip, and seek, and show the playing track's title, artist, and cover.
- **Play queue**: playing a track from any list queues the rest of that list, so playback continues automatically. A track that can't be streamed is skipped.
- **Queue panel**: see what's up next, remove tracks from the queue, or clear it.
- **Play next / last**: choose "Play Next" on any track to have it play right after the current one, or "Play Last" to add it to the end of the queue.
- **Mini player**: a compact player takes over when you scroll down the page.
- **Visualizer**: animated frequency bars that move with the music.
- **Favorites**: save tracks with one click and play them back as a list.
- **Recents**: the last 50 tracks you played, newest first.
- **Custom playlists**: create playlists from the Playlists tab or from the player, add tracks to them from the player or a track's "⋯" menu, rename them, and remove tracks or whole playlists.
- **Picks up where you left off**: the current track, playback position, queue, volume, shuffle, and repeat mode are restored when you reopen Luuney.
- **Data management**: export your data to a file and import it back later or in another browser, or clear the current track, the queue, or everything.
- **Offline notice**: Luuney lets you know when you lose your connection.

Your favorites, recents, playlists, queue, and player settings are saved in your browser's `localStorage`. They stay on your device, aren't synced between browsers, and are lost if you clear the site's data. Use **Export Data** to back them up or move them to another browser.

## Tech Stack

- **[React 19](https://react.dev)**: UI library
- **[TypeScript](https://www.typescriptlang.org)**
- **[Vite](https://vite.dev)**: build tool and dev server
- **[Audius API](https://docs.audius.co)**: music catalog and audio streaming
- **Web Audio API**: powers the visualizer
- **[Vitest](https://vitest.dev)** and **[React Testing Library](https://testing-library.com/docs/react-testing-library/intro)** with jsdom: tests
- **[ESLint](https://eslint.org)**: linting
- **GitHub Actions**: CI
- **npm**: package manager

## Prerequisites

- **Node.js** 22.22.2+ (22.x), 24.15+, or 26+. These are the minimums for the test tools; CI uses Node 24.
- **npm** (bundled with Node.js)

You can check your installed versions with:

```bash
node --version
npm --version
```

## Getting Started

1. Clone the repository:

    ```bash
    git clone https://github.com/mxe1012/luuney.git
    cd luuney
    ```

2. Install the dependencies:

    ```bash
    npm install
    ```

3. Start the development server:

    ```bash
    npm run dev
    ```

4. Open the local URL that Vite prints in your browser.

No environment variables are needed: Luuney calls the public Audius API directly from the browser.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Starts the development server |
| `npm run build` | Type-checks the project and builds it for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the tests in watch mode |
| `npm test -- --run` | Runs the tests once and exits (what CI runs) |

## Testing

Tests live in `src/test/` and mirror the source tree. Each test has the same path as the module it covers:

```
src/ui/dashboard_components/AudioPlayer.tsx
src/test/ui/dashboard_components/AudioPlayer.test.tsx
```

Shared test helpers live at the top of `src/test/`:

- `fixtures.ts`: builders for tracks, artists, playlists, and Audius API responses
- `audioPlayerUIProps.ts`: default props and control handlers for the player UI components
- `library.tsx`: a default `LibraryContext` value and a wrapper that provides it, and the player's controls when given, for components that read from those contexts

A few conventions:

- Each test file starts with `// @vitest-environment jsdom` when it needs a DOM.
- The Audius API is mocked with `vi.mock`, so tests never make network requests.
- jsdom can't play audio or draw on a canvas, so the player and visualizer tests use small fakes for `<audio>`, `AudioContext`, and the canvas.

## Continuous Integration

Every push to `main` and every pull request runs the [CI workflow](.github/workflows/ci.yml) on Node 24. It installs dependencies with `npm ci`, then runs:

1. `npm run lint`
2. `npm run build`
3. `npm test -- --run`

## Project Structure

```
src/
├── index.tsx              # entry point
├── App.tsx                # app shell: dashboard, data pane, offline notice, snackbar provider, footer
├── hooks/                 # useLocalStorage, usePagination, useMediaSession, usePlayerShortcuts, useQueue, useNowPlaying, useLibraryState, useFeed, SnackbarContext, LibraryContext, AudioPlayerControlsContext
├── types/
│   ├── object_types.ts    # tracks, artists, playlists, API shapes and filters
│   ├── prop_types.ts      # component props
│   ├── handler_types.ts   # media session and keyboard shortcut handlers
│   └── context_types.ts   # the context value types
├── utils/
│   ├── data.ts            # Audius API requests
│   └── helpers.ts         # formatting and small utilities
├── ui/
│   ├── Dashboard.tsx      # connects the player, queue and library, and lays out the panes
│   ├── dashboard_components/
│   │   ├── AudioPlayer.tsx            # playback logic and the <audio> element
│   │   ├── audioplayer_components/    # player UI, buttons, visualizer
│   │   ├── PlaylistPane.tsx           # recents, favorites, and playlists tabs
│   │   ├── playlistpane_components/
│   │   ├── SearchListPane.tsx         # track and artist search
│   │   ├── searchlistpane_components/
│   │   ├── TrendingSection.tsx        # loads trending tracks, with time and genre filters
│   │   ├── LatestSection.tsx          # loads the latest tracks, with a genre filter
│   │   ├── TopArtistsSection.tsx      # loads the top artists
│   │   ├── ExtraTrackListPane.tsx     # paginated track list the trending and latest sections show
│   │   └── ExtraArtistListPane.tsx    # paginated artist list the top artists section shows
│   ├── DataPane.tsx       # clear, export, and import saved data
│   ├── OfflineNotice.tsx  # notice shown while the connection is lost
│   └── skeletons/         # loading placeholders
├── styles/                # CSS, one file per area
└── test/                  # tests, mirroring the folders above
```

## Contributing

1. Fork the repository.
2. Create a new branch for your changes:

    ```bash
    git switch -c feature/your-feature
    ```

3. Make your changes and add tests for them under `src/test/`, at the same path as the code you changed.
4. Make sure lint, build, and tests all pass:

    ```bash
    npm run lint
    npm run build
    npm test -- --run
    ```

5. Commit your changes:

    ```bash
    git commit -m "Add your feature"
    ```

6. Push your branch and open a pull request.

## Credits

Built by [Manny E.](https://github.com/mxe1012). All audio is streamed from [Audius](https://audius.co).
