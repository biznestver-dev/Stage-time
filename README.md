# OZ Production

OZ Production is a browser-based event timing and run-of-show tool.

## Features

- Create and manage program cues, including pre-event activities.
- Track elapsed time, delay, and overtime.
- Navigate backward and forward with the footer buttons; use the left and right arrow keys in presentation mode.
- Add technical notes and readiness checks for sound, video, lighting, props, and special effects.
- Display the current cue and next cue in presentation mode.
- Choose durations in minutes/seconds or hours/minutes/seconds.
- Import and export program data, and create reports in Word, Excel, CSV, or print/PDF.

The app opens with an empty program. Event data is entered in the browser and is not included in this public repository.

## Run locally

Open `index.html` in a browser, or start a local server:

```sh
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## GitHub Pages

The application is deployed from the `main` branch by the GitHub Actions workflow.
