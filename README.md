# Focus Flow

A small, single-page Pomodoro-style focus timer. No build step, no dependencies — just open it in a browser.

## Features

- Start / pause / reset a countdown timer with an animated progress ring
- Switch between a 25-minute focus session, a 15-minute focus session, or a 5-minute break
- Logs each completed session (task name, mode, duration, time) to a local, per-day list
- A short chime plays when a session finishes
- Session history is stored in `localStorage`, so it persists between visits

## Running it

No build tools or server required — just open `index.html` in your browser:

```bash
open index.html
```

Or serve it locally with any static file server, e.g.:

```bash
python3 -m http.server 8000
```

then visit `http://localhost:8000`.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page markup and layout |
| `style.css` | Styling and theming |
| `script.js` | Timer logic, session logging, and chime |
