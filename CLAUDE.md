# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the App

No build step required. Open `index.html` directly in a browser. All dependencies are loaded via CDN (Tailwind CSS, MediaPipe).

## Architecture

Zero-dependency, vanilla JS single-page app for learning dance choreography by breaking videos into repeatable segments.

**Tech stack:** HTML5 Video API, Tailwind CDN, ES6 modules as window globals, LocalStorage for persistence.

### Module Responsibilities

- **`scripts/app.js`** — Main orchestrator. Initializes all modules, binds all UI events, coordinates data flow between modules, handles segment selection and navigation.
- **`scripts/player.js`** — Wraps HTML5 Video API. Manages playback state (playing, looping, mirrored, playbackRate, currentSegment). Uses callback-based events via `on()`.
- **`scripts/timeline.js`** — Manages segment markers (visual dividers on video timeline). Renders interactive timeline, handles touch/mouse events. Computes segment time ranges between markers.
- **`scripts/storage.js`** — LocalStorage persistence. Saves/loads segments and player state (mirror mode, playback rate) under key `'dance_segment_data'`.
- **`scripts/audioAnalyzer.js`** — Audio beat detection for AI auto-segmentation ("按节拍自动分割").

### Data Flow

```
UI Events → App.bindEvents() → Player/Timeline methods → state change callbacks → App updates UI → App.saveData() → LocalStorage
```

### State Management

Each module owns its own state. No global state store. Modules expose state changes via callbacks; `app.js` listens and orchestrates UI updates.

### Segment Data Shape

```js
// LocalStorage key: 'dance_segment_data'
{
  segments: [{ id, time, name }],
  playerState: { isMirrored, playbackRate }
}
```

### Keyboard Shortcuts

Space (play/pause), Arrow keys (seek/navigate segments), M (mirror), L (loop).
