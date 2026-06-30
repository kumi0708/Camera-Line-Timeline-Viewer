# Camera Line Timeline Viewer

Web browser app that captures a webcam stream, extracts the center vertical and horizontal 1-pixel lines every frame, and stacks those lines over time as timeline images.

## Features

- Start and stop webcam preview with `getUserMedia()`
- Draw center vertical and horizontal guide lines on the camera preview
- Start and pause timeline capture
- Vertical center line timeline, appended from left to right
- Horizontal center line timeline, appended from top to bottom
- Clear timeline canvases
- Save the current preview and timelines as one PNG image

## Files

- `index.html` - app markup
- `styles.css` - simple analysis-tool style UI
- `script.js` - camera, canvas, capture, clear, and save logic

## Usage

Open the app through a local web server, then press `Start Camera`.

The easiest way on Windows is to double-click:

```text
start-app.bat
```

Then open:

```text
http://127.0.0.1:5173/
```

Alternatively, run the Node server manually from this directory:

```powershell
node server.js
```

Then open:

```text
http://127.0.0.1:5173/
```

Camera access requires a secure browser context. `localhost` and `127.0.0.1` are accepted by modern browsers.

## Completion Criteria

- Browser camera preview is displayed
- The center vertical line is sampled every frame and shown as a horizontal timeline
- The center horizontal line is sampled every frame and shown as a vertical timeline
- `Pause Capture` stops timeline updates
- `Clear` clears timeline images
- `Save Image` downloads the current result as PNG
