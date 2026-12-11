# Database Workflow (`server/db.py` & `signspeak.db`)

Database schema management, `.env` loading, and sample data migration live in `SignSpeak/server/db.py`, using Python's built-in `sqlite3` engine writing to `DATABASE_PATH` (`SignSpeak/server/signspeak.db`).

## Entity Relationship Diagram

```mermaid
erDiagram
    MIGRATIONS {
        TEXT version PK
        TEXT description
        TEXT applied_at
    }
    RECORDING_SESSIONS {
        TEXT session_id PK
        INTEGER frame_count
        REAL duration_seconds
        REAL start_time
        REAL end_time
        TEXT recognized_text
        TEXT metadata_json
        TEXT created_at
    }
    TRANSLATIONS {
        TEXT id PK
        TEXT text
        TEXT session_id
        TEXT source
        TEXT timestamp
    }
    QUICK_PHRASES {
        INTEGER id PK
        TEXT phrase UK
        TEXT category
        INTEGER sort_order
    }
    APP_SETTINGS {
        TEXT key PK
        TEXT value
        TEXT updated_at
    }

    RECORDING_SESSIONS ||--o{ TRANSLATIONS : "session_id (optional link)"
```

## Migration & Sample Seeding Workflow

The migration entrypoint is `migrate_database(seed_sample_data=True, db_path=None)` in `SignSpeak/server/db.py`:

```mermaid
flowchart TD
    Call["migrate_database(seed_sample_data=True)"] --> Resolve["Resolve DATABASE_PATH\n(default: server/signspeak.db)"]
    Resolve --> Init["init_db(): CREATE TABLE IF NOT EXISTS\nfor all 5 tables"]
    Init --> M1["Record migration 001_initial_schema\n(INSERT OR IGNORE)"]
    M1 --> CheckSeed{"seed_sample_data\n== True?"}
    CheckSeed -->|No| Summary["Query row counts & return summary"]
    CheckSeed -->|Yes| SeedSess["INSERT OR IGNORE 3 sample\nrecording_sessions + write\nrecordings/<sid>/metadata.json"]
    SeedSess --> SeedTrans["INSERT OR IGNORE 5 sample\ntranslations for History tab"]
    SeedTrans --> SeedPhrases["INSERT OR IGNORE 13 sample\nquick_phrases"]
    SeedPhrases --> SeedSettings["INSERT OR IGNORE 3 default\napp_settings"]
    SeedSettings --> M2["Record migration 002_seed_sample_data\n(INSERT OR IGNORE)"]
    M2 --> Summary
```

## Sample Data Seeded (`002_seed_sample_data`)

- **`recording_sessions` (3 rows):** `sample_session_hello` (`HELLO`, 42 frames), `sample_session_thanks` (`THANK YOU`, 36 frames), and `sample_session_morning` (`GOOD MORNING`, 54 frames), with mirrored `metadata.json` files under `SignSpeak/server/recordings/`.
- **`translations` (5 rows):** Sample phrases (`Hello, nice to meet you`, `Thank you very much`, `Good morning`, `Please speak slowly`, `How are you?`) immediately served to the frontend History tab (`GET /translations`).
- **`quick_phrases` (13 rows):** Categorized quick phrases (`greetings`, `courtesy`, `responses`, `assistance`, `accessibility`).
- **`app_settings` (3 rows):** `speech_enabled=true`, `auto_translate=true`, `haptic_feedback=true`.

## Running the Migration

From `SignSpeak/server`:

```powershell
python db.py
```

Running `migrate_database(seed_sample_data=True)` is idempotent (`INSERT OR IGNORE`), so re-running it ensures the schema and sample rows exist without duplicating records or overwriting user-added rows.
