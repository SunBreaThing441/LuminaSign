import { Platform } from 'react-native';

export const SERVER_URL = Platform.select({
  web: 'http://localhost:5050',
  ios: 'http://localhost:5050',
  android: 'http://10.0.2.2:5050',
  default: 'http://localhost:5050',
})!;

const DEFAULT_TIMEOUT_MS = 10_000;
const FRAME_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  readonly status: number;
  readonly endpoint: string;

  constructor(message: string, status: number, endpoint: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.endpoint = endpoint;
  }
}

export interface HealthCounts {
  recording_sessions: number;
  translations: number;
  quick_phrases: number;
}

export interface HealthResponse {
  status: string;
  database_path: string;
  counts: HealthCounts;
}

export interface StartRecordingResponse {
  success: boolean;
  session_id: string;
  message: string;
}

export interface ProcessFrameResponse {
  success: boolean;
  session_id: string;
  frame_number: number;
  letter: string | null;
}

export interface StopRecordingResponse {
  success: boolean;
  session_id: string;
  frame_count: number;
  duration_seconds: number;
  message: string;
}

export interface RecordingSession {
  session_id: string;
  frame_count: number;
  duration_seconds?: number;
  start_time?: number;
  end_time?: number | null;
  recognized_text?: string;
  user_metadata?: Record<string, unknown>;
  created_at?: string;
  incomplete?: boolean;
}

export interface RecordingsResponse {
  recordings: RecordingSession[];
}

export interface TranslationRecord {
  id: string;
  text: string;
  session_id: string | null;
  source: string;
  timestamp: string;
}

export interface TranslationsResponse {
  translations: TranslationRecord[];
}

export interface SaveTranslationRequest {
  text: string;
  id?: string;
  session_id?: string | null;
  source?: string;
  timestamp?: string;
}

export interface SaveTranslationResponse {
  success: boolean;
  translation: TranslationRecord;
}

export interface DeleteTranslationsResponse {
  success: boolean;
  message: string;
}

export interface QuickPhraseRecord {
  id: number;
  phrase: string;
  category: string;
  sort_order: number;
}

export interface QuickPhrasesResponse {
  quick_phrases: QuickPhraseRecord[];
}

export interface BackendSettingsMap {
  speech_enabled?: string;
  auto_translate?: string;
  haptic_feedback?: string;
  [key: string]: string | undefined;
}

export interface SettingsResponse {
  settings: BackendSettingsMap;
}

export type ConnectionState = 'online' | 'offline';

export interface ConnectionSnapshot {
  state: ConnectionState;
  latencyMs: number | null;
  health: HealthResponse | null;
  lastCheckedAt: string;
  error?: string;
}

async function requestJson<T>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<T> {
  const controller = new AbortController();
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${SERVER_URL}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      let message = errorText || `Request failed with HTTP ${response.status}`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed?.error) {
          message = String(parsed.error);
        }
      } catch {
        // Keep plain text message
      }
      throw new ApiError(message, response.status, endpoint);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(`Request timed out after ${timeoutMs}ms`, 408, endpoint);
    }
    const message = err instanceof Error ? err.message : 'Network error';
    throw new ApiError(message, 0, endpoint);
  } finally {
    clearTimeout(timeoutHandle);
  }
}

// 1. GET /health
export async function checkHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/health', { method: 'GET' });
}

// 2. POST /start-recording
export async function startRecording(
  metadata: Record<string, unknown> = {}
): Promise<StartRecordingResponse> {
  return requestJson<StartRecordingResponse>('/start-recording', {
    method: 'POST',
    body: JSON.stringify({ metadata }),
  });
}

// 3. POST /process-frame
export async function processFrame(
  frame: string,
  sessionId?: string
): Promise<ProcessFrameResponse> {
  const payload: { frame: string; session_id?: string } = { frame };
  if (sessionId) {
    payload.session_id = sessionId;
  }
  return requestJson<ProcessFrameResponse>(
    '/process-frame',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    FRAME_TIMEOUT_MS
  );
}

// 4. POST /stop-recording
export async function stopRecording(sessionId: string): Promise<StopRecordingResponse> {
  return requestJson<StopRecordingResponse>('/stop-recording', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId }),
  });
}

// 5. GET /recordings
export async function listRecordings(): Promise<RecordingSession[]> {
  const data = await requestJson<RecordingsResponse>('/recordings', { method: 'GET' });
  return data.recordings ?? [];
}

// 6. GET /translations
export async function fetchTranslations(): Promise<TranslationRecord[]> {
  const data = await requestJson<TranslationsResponse>('/translations', { method: 'GET' });
  return data.translations ?? [];
}

// 7. POST /translations
export async function saveTranslation(
  payload: SaveTranslationRequest
): Promise<TranslationRecord> {
  const data = await requestJson<SaveTranslationResponse>('/translations', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return data.translation;
}

// 8. DELETE /translations
export async function clearTranslations(): Promise<DeleteTranslationsResponse> {
  return requestJson<DeleteTranslationsResponse>('/translations', { method: 'DELETE' });
}

// 9. GET /quick-phrases
export async function fetchQuickPhrases(): Promise<QuickPhraseRecord[]> {
  const data = await requestJson<QuickPhrasesResponse>('/quick-phrases', { method: 'GET' });
  return data.quick_phrases ?? [];
}

// 10. GET /settings
export async function fetchSettings(): Promise<BackendSettingsMap> {
  const data = await requestJson<SettingsResponse>('/settings', { method: 'GET' });
  return data.settings ?? {};
}

// 11. PUT /settings
export async function updateSettings(
  partial: Record<string, string | boolean>
): Promise<BackendSettingsMap> {
  const normalized: Record<string, string> = {};
  for (const [key, value] of Object.entries(partial)) {
    normalized[key] = String(value);
  }
  const data = await requestJson<SettingsResponse>('/settings', {
    method: 'PUT',
    body: JSON.stringify(normalized),
  });
  return data.settings ?? {};
}

// Live connection monitoring helper backed by GET /health
export async function probeConnection(): Promise<ConnectionSnapshot> {
  const startedAt = Date.now();
  try {
    const health = await checkHealth();
    return {
      state: health.status === 'ok' ? 'online' : 'offline',
      latencyMs: Date.now() - startedAt,
      health,
      lastCheckedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      state: 'offline',
      latencyMs: null,
      health: null,
      lastCheckedAt: new Date().toISOString(),
      error: err instanceof Error ? err.message : 'Unable to reach backend',
    };
  }
}

export function subscribeHealthMonitor(
  onSnapshot: (snapshot: ConnectionSnapshot) => void,
  intervalMs: number = 15_000
): () => void {
  let cancelled = false;

  const runCheck = async () => {
    const snapshot = await probeConnection();
    if (!cancelled) {
      onSnapshot(snapshot);
    }
  };

  void runCheck();
  const timer = setInterval(() => {
    void runCheck();
  }, intervalMs);

  return () => {
    cancelled = true;
    clearInterval(timer);
  };
}

export const apiClient = {
  serverUrl: SERVER_URL,
  checkHealth,
  startRecording,
  processFrame,
  stopRecording,
  listRecordings,
  fetchTranslations,
  saveTranslation,
  clearTranslations,
  fetchQuickPhrases,
  fetchSettings,
  updateSettings,
  probeConnection,
  subscribeHealthMonitor,
};
