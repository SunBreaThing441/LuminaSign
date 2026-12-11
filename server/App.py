# server.py
from datetime import datetime, timezone
from flask import Flask, request, jsonify
from flask_cors import CORS
import os, time, json, base64
import cv2, numpy as np
import mediapipe as mp
import joblib

# ---------- YOUR OWN helper -----------------
from db import (
    get_connection,
    get_db_path,
    get_recordings_dir,
    init_db,
    load_env,
    resolve_server_path,
)
from preprocess_keypoints import preprocess_keypoints
from blur_detection import is_blurry            # keep if you need blur tagging

load_env()
init_db()

# ---------------------------------------------------------------------
app = Flask(__name__)
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'signspeak-dev-secret-key')

raw_origins = os.getenv('ALLOWED_ORIGINS', '*')
cors_origins = '*' if raw_origins.strip() == '*' else [o.strip() for o in raw_origins.split(',') if o.strip()]
CORS(app, resources={r"/*": {"origins": cors_origins}})

# now explicitly add the Allow-Origin header on every response
@app.after_request
def add_cors_headers(response):
    response.headers['Access-Control-Allow-Origin']  = '*' if cors_origins == '*' else raw_origins
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type,Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PUT,DELETE,OPTIONS'
    return response

# ---------- paths / constants ----------------------------------------
RECORDINGS_DIR = str(get_recordings_dir())
os.makedirs(RECORDINGS_DIR, exist_ok=True)
BLUR_THRESHOLD = float(os.getenv('BLUR_THRESHOLD', '100.0'))
MIN_DETECTION_CONFIDENCE = float(os.getenv('MIN_DETECTION_CONFIDENCE', '0.5'))

# ---------- load model + labels --------------------------------------
MODEL_PATH = resolve_server_path(os.getenv('MODEL_PATH', 'random_forest_model.pkl'))
LABELS_PATH = resolve_server_path(os.getenv('LABELS_PATH', 'label_classes.txt'))
MODEL = joblib.load(str(MODEL_PATH))
with open(LABELS_PATH, encoding='utf-8') as f:
    LABELS = [ln.strip() for ln in f]

# ---------- runtime state --------------------------------------------
active_recordings = {}

# ---------- MediaPipe -------------------------------------------------
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=True,
    max_num_hands=1,
    min_detection_confidence=MIN_DETECTION_CONFIDENCE,
)

def extract_keypoints(frame):
    """Return np array shape (1, 21, 3) or None if no hand."""
    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    res = hands.process(rgb)
    if res.multi_hand_landmarks:
        lm = res.multi_hand_landmarks[0].landmark
        kp = np.array([[p.x, p.y, p.z] for p in lm]).reshape(1, 21, 3)
        return kp
    return None

# =====================================================================
#                           ROUTES
# =====================================================================

@app.get('/health')
def health_check():
    with get_connection() as conn:
        counts = {
            'recording_sessions': conn.execute('SELECT COUNT(*) FROM recording_sessions').fetchone()[0],
            'translations': conn.execute('SELECT COUNT(*) FROM translations').fetchone()[0],
            'quick_phrases': conn.execute('SELECT COUNT(*) FROM quick_phrases').fetchone()[0],
        }
    return jsonify({
        'status': 'ok',
        'database_path': str(get_db_path()),
        'counts': counts,
    })


@app.post('/start-recording')
def start_recording():
    session_id = str(int(time.time()))
    session_dir = os.path.join(RECORDINGS_DIR, session_id)
    os.makedirs(session_dir, exist_ok=True)
    start_ts = time.time()
    metadata = (request.get_json(silent=True) or {}).get('metadata', {})

    active_recordings[session_id] = {
        'frame_count': 0,
        'directory': session_dir,
        'start_time': start_ts,
        'metadata': metadata,
        'letters': [],
    }
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO recording_sessions (
                session_id, frame_count, duration_seconds, start_time, end_time,
                recognized_text, metadata_json, created_at
            ) VALUES (?, 0, 0.0, ?, NULL, '', ?, ?)
            """,
            (
                session_id,
                start_ts,
                json.dumps(metadata),
                datetime.now(timezone.utc).isoformat(),
            ),
        )
    return jsonify({
        'success': True,
        'session_id': session_id,
        'message': 'Recording session started',
    })


@app.post('/process-frame')
def process_frame():
    data = request.get_json(force=True)
    if 'frame' not in data:
        return jsonify({'error': 'No frame provided'}), 400

    # ------------ session bookkeeping --------------------------------
    session_id = data.get('session_id') or str(int(time.time()))
    session = active_recordings.setdefault(
        session_id,
        {
            'frame_count': 0,
            'directory': os.path.join(RECORDINGS_DIR, session_id),
            'start_time': time.time(),
            'metadata': {},
            'letters': [],
        }
    )
    frame_no = session['frame_count']

    # ------------ decode base64 --------------------------------------
    try:
        img_bytes = base64.b64decode(data['frame'].split(',')[-1])
        frame = cv2.imdecode(np.frombuffer(img_bytes, np.uint8), cv2.IMREAD_COLOR)
    except Exception as e:
        return jsonify({'error': f'Bad image: {e}'}), 400

    # ------------ (optional) save frame ------------------------------
    blur_flag = is_blurry(frame, threshold=BLUR_THRESHOLD)
    save_dir = os.path.join(session['directory'], 'blurry' if blur_flag else '')
    os.makedirs(save_dir, exist_ok=True)
    cv2.imwrite(os.path.join(save_dir, f'frame_{frame_no:06d}.jpg'), frame)

    # ------------ keypoints + model ----------------------------------
    letter = None
    kp = extract_keypoints(frame)
    if kp is not None:
        proc = preprocess_keypoints(kp)[0].reshape(1, -1)  # (1,63)
        idx = int(MODEL.predict(proc)[0])
        letter = LABELS[idx]
        session.setdefault('letters', []).append(letter)

    session['frame_count'] += 1

    return jsonify({
        'success': True,
        'session_id': session_id,
        'frame_number': frame_no,
        'letter': letter,
    })


@app.post('/stop-recording')
def stop_recording():
    payload = request.get_json(silent=True) or {}
    session_id = payload.get('session_id')
    if not session_id or session_id not in active_recordings:
        return jsonify({'error': 'Invalid session ID'}), 400

    session = active_recordings.pop(session_id)
    end_ts = time.time()
    duration = end_ts - session.get('start_time', end_ts)
    recognized_text = ''.join(session.get('letters', []))

    meta = {
        'session_id': session_id,
        'frame_count': session['frame_count'],
        'duration_seconds': duration,
        'start_time': session.get('start_time', end_ts),
        'end_time': end_ts,
        'recognized_text': recognized_text,
        'user_metadata': session.get('metadata', {}),
    }
    os.makedirs(session['directory'], exist_ok=True)
    with open(os.path.join(session['directory'], 'metadata.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=2)

    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO recording_sessions (
                session_id, frame_count, duration_seconds, start_time, end_time,
                recognized_text, metadata_json, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                session['frame_count'],
                duration,
                meta['start_time'],
                end_ts,
                recognized_text,
                json.dumps(meta['user_metadata']),
                datetime.now(timezone.utc).isoformat(),
            ),
        )

    return jsonify({
        'success': True,
        'session_id': session_id,
        'frame_count': session['frame_count'],
        'duration_seconds': duration,
        'message': 'Recording stopped successfully',
    })


@app.get('/recordings')
def list_recordings():
    recs_by_id = {}
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT session_id, frame_count, duration_seconds, start_time, end_time,
                   recognized_text, metadata_json, created_at
            FROM recording_sessions
            ORDER BY start_time DESC
            """
        ).fetchall()
        for row in rows:
            recs_by_id[row['session_id']] = {
                'session_id': row['session_id'],
                'frame_count': row['frame_count'],
                'duration_seconds': row['duration_seconds'],
                'start_time': row['start_time'],
                'end_time': row['end_time'],
                'recognized_text': row['recognized_text'],
                'user_metadata': json.loads(row['metadata_json'] or '{}'),
                'created_at': row['created_at'],
            }

    for sid in os.listdir(RECORDINGS_DIR):
        path = os.path.join(RECORDINGS_DIR, sid)
        if os.path.isdir(path) and sid not in recs_by_id:
            meta_file = os.path.join(path, 'metadata.json')
            if os.path.exists(meta_file):
                with open(meta_file, encoding='utf-8') as f:
                    recs_by_id[sid] = json.load(f)
            else:
                count = len([f for f in os.listdir(path) if f.endswith('.jpg')])
                recs_by_id[sid] = {'session_id': sid, 'frame_count': count, 'incomplete': True}
    return jsonify({'recordings': list(recs_by_id.values())})


@app.get('/translations')
def list_translations():
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT id, text, session_id, source, timestamp
            FROM translations
            ORDER BY timestamp DESC
            """
        ).fetchall()
    return jsonify({'translations': [dict(row) for row in rows]})


@app.post('/translations')
def create_translation():
    data = request.get_json(silent=True) or {}
    text = (data.get('text') or '').strip()
    if not text:
        return jsonify({'error': 'Translation text is required'}), 400

    record = {
        'id': str(data.get('id') or f'tr-{int(time.time() * 1000)}'),
        'text': text,
        'session_id': data.get('session_id'),
        'source': data.get('source') or 'camera',
        'timestamp': data.get('timestamp') or datetime.now(timezone.utc).isoformat(),
    }
    with get_connection() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO translations (id, text, session_id, source, timestamp)
            VALUES (?, ?, ?, ?, ?)
            """,
            (record['id'], record['text'], record['session_id'], record['source'], record['timestamp']),
        )
    return jsonify({'success': True, 'translation': record}), 201


@app.delete('/translations')
def delete_translations():
    with get_connection() as conn:
        conn.execute('DELETE FROM translations')
    return jsonify({'success': True, 'message': 'Translation history cleared'})


@app.get('/quick-phrases')
def list_quick_phrases():
    with get_connection() as conn:
        rows = conn.execute(
            'SELECT id, phrase, category, sort_order FROM quick_phrases ORDER BY sort_order ASC, id ASC'
        ).fetchall()
    return jsonify({'quick_phrases': [dict(row) for row in rows]})


@app.get('/settings')
def get_settings():
    with get_connection() as conn:
        rows = conn.execute('SELECT key, value, updated_at FROM app_settings').fetchall()
    settings = {row['key']: row['value'] for row in rows}
    return jsonify({'settings': settings})


@app.put('/settings')
def update_settings():
    data = request.get_json(silent=True) or {}
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        for key, value in data.items():
            conn.execute(
                'INSERT OR REPLACE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)',
                (str(key), str(value), now_iso),
            )
    return get_settings()

# =====================================================================
if __name__ == '__main__':
    host = os.getenv('HOST', '0.0.0.0')
    port = int(os.getenv('PORT', '5050'))
    debug = os.getenv('FLASK_DEBUG', 'true').lower() in ('1', 'true', 'yes', 'on')
    app.run(host=host, port=port, debug=debug)

