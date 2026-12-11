"""Database schema, .env loader, and sample data migration for SignSpeak backend."""

from __future__ import annotations

import json
import os
import sqlite3
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

SERVER_DIR = Path(__file__).resolve().parent


def load_env(env_path: str | Path | None = None) -> Path | None:
    """Load key=value pairs from a .env file into os.environ without overwriting existing vars."""
    candidates = (
        [Path(env_path)]
        if env_path is not None
        else [SERVER_DIR / '.env', SERVER_DIR.parent / '.env']
    )
    for path in candidates:
        if not path.is_file():
            continue
        for raw_line in path.read_text(encoding='utf-8').splitlines():
            line = raw_line.strip()
            if not line or line.startswith('#'):
                continue
            if line.startswith('export '):
                line = line[len('export '):].strip()
            if '=' not in line:
                continue
            key, value = line.split('=', 1)
            key = key.strip()
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in ('"', "'"):
                value = value[1:-1]
            os.environ.setdefault(key, value)
        return path
    return None


load_env()


def resolve_server_path(raw_path: str) -> Path:
    """Resolve a path relative to the server directory if not already absolute."""
    path = Path(raw_path)
    return path if path.is_absolute() else SERVER_DIR / path


def get_db_path() -> Path:
    """Return the configured SQLite database file path."""
    return resolve_server_path(os.getenv('DATABASE_PATH', 'signspeak.db'))


def get_recordings_dir() -> Path:
    """Return the configured recordings directory path."""
    return resolve_server_path(os.getenv('RECORDINGS_DIR', 'recordings'))


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Open a SQLite connection with row access by column name."""
    target = db_path or get_db_path()
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path | None = None) -> None:
    """Create database tables if they do not already exist."""
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS migrations (
                version TEXT PRIMARY KEY,
                description TEXT NOT NULL,
                applied_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS recording_sessions (
                session_id TEXT PRIMARY KEY,
                frame_count INTEGER NOT NULL DEFAULT 0,
                duration_seconds REAL NOT NULL DEFAULT 0.0,
                start_time REAL NOT NULL,
                end_time REAL,
                recognized_text TEXT NOT NULL DEFAULT '',
                metadata_json TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS translations (
                id TEXT PRIMARY KEY,
                text TEXT NOT NULL,
                session_id TEXT,
                source TEXT NOT NULL DEFAULT 'camera',
                timestamp TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS quick_phrases (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                phrase TEXT NOT NULL UNIQUE,
                category TEXT NOT NULL DEFAULT 'general',
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )


def _seed_sample_data(conn: sqlite3.Connection) -> dict[str, int]:
    """Insert initial sample data idempotently for running and testing the frontend."""
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    now_ts = time.time()

    sample_sessions = [
        (
            'sample_session_hello',
            42,
            14.5,
            now_ts - 3600,
            now_ts - 3585.5,
            'HELLO',
            json.dumps({'language': 'ASL', 'device': 'web', 'sample': True}),
            (now - timedelta(minutes=60)).isoformat(),
        ),
        (
            'sample_session_thanks',
            36,
            12.0,
            now_ts - 1800,
            now_ts - 1788.0,
            'THANK YOU',
            json.dumps({'language': 'ASL', 'device': 'web', 'sample': True}),
            (now - timedelta(minutes=30)).isoformat(),
        ),
        (
            'sample_session_morning',
            54,
            18.2,
            now_ts - 900,
            now_ts - 881.8,
            'GOOD MORNING',
            json.dumps({'language': 'ASL', 'device': 'web', 'sample': True}),
            (now - timedelta(minutes=15)).isoformat(),
        ),
    ]

    conn.executemany(
        """
        INSERT OR IGNORE INTO recording_sessions (
            session_id, frame_count, duration_seconds, start_time, end_time,
            recognized_text, metadata_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        sample_sessions,
    )

    # Mirror sample recording metadata files on disk so /recordings filesystem checks stay consistent.
    recordings_dir = get_recordings_dir()
    recordings_dir.mkdir(parents=True, exist_ok=True)
    for sid, frames, dur, start_t, end_t, text, meta_raw, _ in sample_sessions:
        session_dir = recordings_dir / sid
        session_dir.mkdir(parents=True, exist_ok=True)
        meta_file = session_dir / 'metadata.json'
        if not meta_file.exists():
            meta_payload = {
                'session_id': sid,
                'frame_count': frames,
                'duration_seconds': dur,
                'start_time': start_t,
                'end_time': end_t,
                'recognized_text': text,
                'user_metadata': json.loads(meta_raw),
            }
            meta_file.write_text(json.dumps(meta_payload, indent=2), encoding='utf-8')

    sample_translations = [
        (
            'sample-tr-1',
            'Hello, nice to meet you',
            'sample_session_hello',
            'sample',
            (now - timedelta(minutes=58)).isoformat(),
        ),
        (
            'sample-tr-2',
            'Thank you very much',
            'sample_session_thanks',
            'sample',
            (now - timedelta(minutes=28)).isoformat(),
        ),
        (
            'sample-tr-3',
            'Good morning',
            'sample_session_morning',
            'sample',
            (now - timedelta(minutes=14)).isoformat(),
        ),
        (
            'sample-tr-4',
            'Please speak slowly',
            None,
            'quick_phrase',
            (now - timedelta(minutes=10)).isoformat(),
        ),
        (
            'sample-tr-5',
            'How are you?',
            None,
            'quick_phrase',
            (now - timedelta(minutes=5)).isoformat(),
        ),
    ]

    conn.executemany(
        """
        INSERT OR IGNORE INTO translations (id, text, session_id, source, timestamp)
        VALUES (?, ?, ?, ?, ?)
        """,
        sample_translations,
    )

    sample_phrases = [
        ('Hello', 'greetings', 1),
        ('Thank you', 'courtesy', 2),
        ('Yes', 'responses', 3),
        ('No', 'responses', 4),
        ('Please', 'courtesy', 5),
        ('Help', 'assistance', 6),
        ('I need assistance', 'assistance', 7),
        ('How are you?', 'greetings', 8),
        ('Good morning', 'greetings', 9),
        ('Good night', 'greetings', 10),
        ('I am deaf', 'accessibility', 11),
        ('Please speak slowly', 'accessibility', 12),
        ('Can you repeat?', 'accessibility', 13),
    ]

    conn.executemany(
        """
        INSERT OR IGNORE INTO quick_phrases (phrase, category, sort_order)
        VALUES (?, ?, ?)
        """,
        sample_phrases,
    )

    default_settings = [
        ('speech_enabled', 'true', now_iso),
        ('auto_translate', 'true', now_iso),
        ('haptic_feedback', 'true', now_iso),
    ]

    conn.executemany(
        """
        INSERT OR IGNORE INTO app_settings (key, value, updated_at)
        VALUES (?, ?, ?)
        """,
        default_settings,
    )

    return {
        'recording_sessions': conn.execute('SELECT COUNT(*) FROM recording_sessions').fetchone()[0],
        'translations': conn.execute('SELECT COUNT(*) FROM translations').fetchone()[0],
        'quick_phrases': conn.execute('SELECT COUNT(*) FROM quick_phrases').fetchone()[0],
        'app_settings': conn.execute('SELECT COUNT(*) FROM app_settings').fetchone()[0],
    }


def migrate_database(
    seed_sample_data: bool = True,
    db_path: Path | None = None,
) -> dict[str, Any]:
    """Migrate the database schema and optionally seed sample data for the frontend."""
    target = db_path or get_db_path()
    init_db(target)
    now_iso = datetime.now(timezone.utc).isoformat()

    with get_connection(target) as conn:
        conn.execute(
            """
            INSERT OR IGNORE INTO migrations (version, description, applied_at)
            VALUES (?, ?, ?)
            """,
            ('001_initial_schema', 'Create sessions, translations, quick_phrases, and settings tables', now_iso),
        )

        counts: dict[str, int]
        if seed_sample_data:
            counts = _seed_sample_data(conn)
            conn.execute(
                """
                INSERT OR IGNORE INTO migrations (version, description, applied_at)
                VALUES (?, ?, ?)
                """,
                ('002_seed_sample_data', 'Seed sample ASL sessions, translations, quick phrases, and settings', now_iso),
            )
        else:
            counts = {
                'recording_sessions': conn.execute('SELECT COUNT(*) FROM recording_sessions').fetchone()[0],
                'translations': conn.execute('SELECT COUNT(*) FROM translations').fetchone()[0],
                'quick_phrases': conn.execute('SELECT COUNT(*) FROM quick_phrases').fetchone()[0],
                'app_settings': conn.execute('SELECT COUNT(*) FROM app_settings').fetchone()[0],
            }

        migrations = [
            dict(row)
            for row in conn.execute('SELECT version, description, applied_at FROM migrations ORDER BY version').fetchall()
        ]

    return {
        'success': True,
        'database_path': str(target),
        'migrations_applied': migrations,
        'counts': counts,
    }


if __name__ == '__main__':
    result = migrate_database(seed_sample_data=True)
    print(json.dumps(result, indent=2))
