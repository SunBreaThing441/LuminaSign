# SignSpeak End-to-End Workflows

This directory documents the workflows for the **Frontend** (`UI_expo`), **Backend** (`server`), and **Database** (`server/db.py` + `signspeak.db`).

## Documents

- [Frontend Workflow](./frontend-workflow.md) — Expo Router navigation, camera frame capture, letter stabilization, and backend history sync
- [Backend Workflow](./backend-workflow.md) — `.env` configuration, MediaPipe + RandomForest inference pipeline, and Flask REST endpoints
- [Database Workflow](./database-workflow.md) — SQLite schema, `migrate_database()` sample seeding, and session/history persistence

## System Architecture & Data Flow

```mermaid
flowchart LR
    UI["Frontend (UI_expo)\nhttp://localhost:8081"] <-->|HTTP / JSON| API["Backend (Flask App.py)\nhttp://localhost:5050"]
    API <-->|sqlite3| DB[("SQLite (signspeak.db)\nsessions, translations, phrases, settings")]
    API -->|Save JPEGs & metadata.json| FS["Disk Storage\nserver/recordings/"]
    API -->|Keypoints + Classification| ML["MediaPipe Hands +\nrandom_forest_model.pkl"]
```

## End-to-End Lifecycle

```mermaid
sequenceDiagram
    participant Dev as Startup / Migration
    participant DB as SQLite (signspeak.db)
    participant API as Flask (App.py)
    participant UI as Expo Web (UI_expo)

    Dev->>DB: python db.py -> migrate_database(seed_sample_data=True)
    DB-->>Dev: Schema 001 + sample rows 002 applied

    Dev->>API: python App.py (loads server/.env & init_db)
    Dev->>UI: npx expo start --web
    UI->>API: GET /translations
    API->>DB: SELECT * FROM translations ORDER BY timestamp DESC
    DB-->>API: Migrated sample + saved translations
    API-->>UI: JSON translations list

    Note over UI,API: Live Recording & Recognition Flow
    UI->>API: GET /recordings (reachability check)
    UI->>API: POST /start-recording
    API->>DB: INSERT INTO recording_sessions
    loop Every 500ms while recording
        UI->>API: POST /process-frame (base64 JPEG)
        API->>API: is_blurry() -> MediaPipe Hands -> preprocess_keypoints() -> MODEL.predict()
        API-->>UI: { letter, frame_number, session_id }
    end
    UI->>API: POST /stop-recording
    API->>DB: INSERT OR REPLACE recording_sessions (duration, frame_count, recognized_text)
    UI->>API: POST /translations (when letter stabilizes)
    API->>DB: INSERT INTO translations
```

## Standard Execution Order

1. **Configure environment:** Ensure `SignSpeak/server/.env` exists (`PORT=5050`, `DATABASE_PATH=signspeak.db`, `MODEL_PATH=random_forest_model.pkl`).
2. **Migrate & seed database:** Run `python db.py` inside `SignSpeak/server` to execute `migrate_database(seed_sample_data=True)`.
3. **Start backend:** Run `App.py` on port `5050` (`http://localhost:5050`).
4. **Start frontend:** Run `npx expo start --web` in `SignSpeak/UI_expo` (`http://localhost:8081`).
