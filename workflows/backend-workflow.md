# Backend Workflow (`server`)

The backend is a Flask REST API (`SignSpeak/server/App.py`) driven by `SignSpeak/server/.env`, SQLite persistence (`SignSpeak/server/db.py`), MediaPipe Hands keypoint extraction, and a scikit-learn `RandomForestClassifier` (`random_forest_model.pkl`).

## Startup & Configuration Flow

```mermaid
flowchart TD
    Env["Load SignSpeak/server/.env\nvia load_env()"] --> DBInit["Initialize SQLite schema\nvia init_db()"]
    DBInit --> CORS["Configure Flask SECRET_KEY\nand CORS (ALLOWED_ORIGINS)"]
    CORS --> ModelLoad["Load MODEL_PATH (random_forest_model.pkl)\nand LABELS_PATH (label_classes.txt)"]
    ModelLoad --> MP["Initialize MediaPipe Hands\n(static_image_mode=True, max_num_hands=1,\nMIN_DETECTION_CONFIDENCE=0.5)"]
    MP --> Serve["Start Flask server\nHOST:PORT (0.0.0.0:5050)"]
```

## Environment Variables (`server/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `FLASK_ENV` | `development` | Flask environment mode |
| `FLASK_APP` | `App.py` | Flask application entrypoint |
| `FLASK_DEBUG` | `true` | Enables Flask debug mode & reloader |
| `HOST` | `0.0.0.0` | Network interface to bind |
| `PORT` | `5050` | HTTP server port (matches frontend `SERVER_URL`) |
| `SECRET_KEY` | dev secret | Flask `app.config['SECRET_KEY']` |
| `ALLOWED_ORIGINS` | `*` | Allowed CORS origins |
| `MODEL_PATH` | `random_forest_model.pkl` | Trained classifier file |
| `LABELS_PATH` | `label_classes.txt` | Class index to ASL label mapping |
| `BLUR_THRESHOLD` | `100.0` | Laplacian variance cutoff in `is_blurry()` |
| `MIN_DETECTION_CONFIDENCE` | `0.5` | MediaPipe Hands confidence threshold |
| `DATABASE_PATH` | `signspeak.db` | SQLite database file path |
| `RECORDINGS_DIR` | `recordings` | Directory for captured frames and `metadata.json` |

## Frame Processing & Inference Pipeline

```mermaid
flowchart LR
    Req["POST /process-frame\n{ frame, session_id }"] --> Decode["Base64 decode +\ncv2.imdecode()"]
    Decode --> Blur["is_blurry(frame, BLUR_THRESHOLD)\nLaplacian variance check"]
    Blur -->|Blurry| SaveBlurry["Save to recordings/<sid>/blurry/"]
    Blur -->|Sharp| SaveSharp["Save to recordings/<sid>/"]
    SaveBlurry --> KP
    SaveSharp --> KP
    KP["extract_keypoints(frame)\nMediaPipe Hands -> shape (1, 21, 3)"] -->|Hand found| Prep["preprocess_keypoints()\ncenter + max-abs normalize -> (1, 63)"]
    KP -->|No hand| RespNull["Return { letter: null }"]
    Prep --> Pred["MODEL.predict(proc)\n-> LABELS[idx]"]
    Pred --> RespLetter["Return { success: true, session_id, frame_number, letter }"]
```

## API Endpoints

| Method & Path | Purpose | Backing Store |
| --- | --- | --- |
| `GET /health` | Service status and table counts | SQLite (`signspeak.db`) |
| `POST /start-recording` | Creates recording directory and starts session | Memory + `recording_sessions` |
| `POST /process-frame` | Saves frame, runs MediaPipe + RandomForest, returns `letter` | Disk + Memory |
| `POST /stop-recording` | Finalizes duration, writes `metadata.json`, updates session row | Disk + `recording_sessions` |
| `GET /recordings` | Lists all sessions from DB merged with disk folders | `recording_sessions` + Disk |
| `GET /translations` | Returns translation history ordered newest-first | `translations` |
| `POST /translations` | Saves a translation entry | `translations` |
| `DELETE /translations` | Clears all translation history | `translations` |
| `GET /quick-phrases` | Returns seeded quick phrases ordered by `sort_order` | `quick_phrases` |
| `GET /settings` | Returns persisted app settings map | `app_settings` |
| `PUT /settings` | Upserts key/value pairs in `app_settings` | `app_settings` |
