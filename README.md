# DoodleVideoStudio

YouTube Shorts **9:14** animation studio built with Angular 22, Playwright, and FFmpeg.

## Prerequisites

- **Node.js** (v20+ recommended)
- **FFmpeg** installed and available on your system `PATH` (`ffmpeg -version`)

## Setup

Install dependencies and Playwright's Chromium browser:

```bash
npm install
npx playwright install chromium
```

## Running the App & Recorder

You need two terminals running:

1. **Start the Playwright + FFmpeg recorder server** (listens on `http://localhost:4300`):

   ```bash
   npm run recorder
   ```

2. **Start the Angular development server** (listens on `http://localhost:4200`):

   ```bash
   npm start
   ```

3. Open **`http://localhost:4200/yt-short`** in your browser.

## Recording a 9:14 Video

1. Click **Select Area (9:14)** in the top bar.
2. Drag the **9:14** selection box over the area you want to capture.
   - Resize proportionally using the 4 corner handles or the **Size (9:14)** slider.
   - Click **Snap** to align the selection directly to the `9:14` animation stage.
3. Choose **FPS**: `30`, `45`, or `60`.
4. Choose **Duration**: `4s`, `8s`, or `12s`.
5. Click **Record MP4**.
   - Playwright renders the selected area at high DPI (`1080×1680` HD, `libx264`, `yuv420p`) and steps animations deterministically at your chosen FPS.
   - The `.mp4` downloads automatically in the browser and is also saved under `recordings/`.

## Build & Tests

```bash
# Production build
npm run build

# Unit tests (Vitest)
npm test
```
