# Upright — Privacy-First Posture Monitoring Assistant

Upright is a desktop application designed to monitor your posture, protect your physical health, and safeguard your personal privacy. Built using Electron, React, and MediaPipe Pose, it performs all camera frame analysis locally, fully offline, and in system memory (RAM) — ensuring no photos or raw biometric data ever touch your hard drive or leak onto the internet.

---

## 1. Tech Stack

- **Frontend Shell:** Electron
- **User Interface:** React (built using Vite and functional components)
- **Computer Vision:** MediaPipe Pose (`@mediapipe/tasks-vision` local WebAssembly build)
- **Database:** SQLite (local persistent storage via `better-sqlite3` in Electron's main process)
- **Styling:** Vanilla CSS, styled with a high-density, panel-based UI matching **LeetCode's dark/light interface**
- **IPC communication:** Secure `ipcMain` / `ipcRenderer` channel routing with `contextIsolation: true` and `nodeIntegration: false`

---

## 2. Privacy-First Architecture & Enforcements

Upright enforces privacy in code, not just UI copy, through the following technical mechanisms:

*   **In-Memory Frame Analysis:** The app never streams continuous webcam footage. During a check, it programmatically opens the webcam stream, captures a **single image frame** onto an offscreen canvas in RAM, and immediately terminates the stream (turning off the webcam LED light). MediaPipe evaluates the image buffer in-memory, and the buffer is instantly cleared and garbage collected.
*   **Zero File Storage of Media:** Under no code path are images, video frames, or audio saved to disk.
*   **Locked-Down Network Layer:** An Electron Session web request interceptor intercepts all outbound traffic, blocking any request that does not originate from `file://` or `localhost` (used for the Vite dev server). No fetch, XHR, or WebSocket calls can leak data to external servers.
*   **Metadata-Only Database:** The SQLite database (`upright.db` located in your OS appData folder) only stores session duration metrics, date/time logs, overall posture classification (`good` or `poor`), check counts, and reminder triggers. No raw landmark coordinate structures or facial vectors are saved.

---

## 3. Posture Detection & Personal Calibration

Upright calculates posture using key landmark vectors: nose, ears, and shoulders. Rather than using hardcoded angles that fail under different mounting heights or body shapes, the app uses a **Personal Calibration** routine:

1.  **Baseline Generation:** During calibration, the app calculates:
    *   **Neck-Shoulder Ratio:** The vertical distance from your ears' midpoint to your shoulders' midpoint, normalized by your shoulder width (making the measurement distance-invariant).
    *   **Shoulder Slant:** Height difference between your left and right shoulders normalized by shoulder width (detects tilted seating).
    *   **Head Slant:** The rotation angle of the ears' baseline (detects head tilt).
2.  **Sensitivity Alignment:** The `sensitivity` slider in settings adjusts the tolerance threshold dynamically.
    *   **High Sensitivity:** Narrower tolerance bounds. Small slouches or neck drops will cross the threshold and trigger warnings.
    *   **Low Sensitivity:** Wider tolerance bounds. More lenient.
3.  **Sustained Check Filter:** To prevent false positives from temporary movements (e.g., taking a sip of water), alerts are only triggered when poor posture is detected across *multiple consecutive checks* (customizable via the `Sustained Error Threshold` slider).

---

## 4. Setup & Running Locally

### Prerequisites

Ensure you have **Node.js (v20+ recommended)** and **npm** installed.

### Installation

1. Clone or download this project to a local directory.
2. In the project root, install all dependencies:
   ```bash
   npm install
   ```
3. Rebuild the native SQLite library (`better-sqlite3`) against your local Electron headers:
   ```bash
   npm run rebuild
   ```

### Running Development Server

To launch the Vite development server and the Electron application concurrently with hot-reloading:
   ```bash
   npm run dev
   ```

### Building for Production

To compile and bundle the React code into static assets for local packaging:
   ```bash
   npm run build
   ```

---

## 5. Directory Structure

```
├── main/
│   ├── db.js          # SQLite manager (better-sqlite3 configuration and CRUD)
│   ├── index.js       # Electron main shell, background timers, tray, and IPC
│   └── preload.js     # Secure contextBridge API definition
├── public/
│   ├── models/        # Local MediaPipe Pose model (pose_landmarker_lite.task)
│   └── wasm/          # Local MediaPipe WebAssembly binaries
├── src/
│   ├── components/    # React panel layout pages (Dashboard, Sessions, Settings, etc.)
│   ├── hooks/         # usePosture custom hook (state machine, camera, & CV logic)
│   ├── App.jsx        # Main React hub, top bar, theme routers
│   ├── index.css      # Core LeetCode dark/light styling system
│   └── main.jsx       # React DOM renderer
├── package.json       # Electron/Vite configuration
├── schema.sql         # SQL schema reference
└── vite.config.js     # Bundling presets with relative asset base configs
```

---

## 6. Error & Webcam Handling

*   **No-Camera-Detected / Permission Denial:** The application queries webcam access inside a `try/catch` wrapper. If camera permission is denied or no devices are connected, the app gracefully flags a clear warnings banner in the UI ("Could not access webcam. Please check permissions and connection.") rather than breaking the UI.
*   **Obscured View Diagnostics:** If you sit out of frame or the camera is blocked, the diagnostics panel warns you immediately ("No upper body detected. Please align yourself with the camera.") so you can re-adjust.
