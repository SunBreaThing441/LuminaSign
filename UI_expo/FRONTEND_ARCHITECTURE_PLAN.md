# SignSpeak Frontend Rebuild — Architecture & Design Plan (`UI_expo`)

> **Phase 1 Deliverable (Audit & Architecture Plan)**  
> **Scope:** Redesign and rebuild `SignSpeak/UI_expo/` only. Zero changes to `SignSpeak/server/` (`App.py`, `db.py`, `signspeak.db`, `random_forest_model.pkl`, `label_classes.txt`, `.env`).

---

## 1. Executive Audit of Current Codebase

### 1.1 Backend Contract Audit (`SignSpeak/server/App.py` & `db.py`)
The Flask backend runs on `http://localhost:5050` (bound to `0.0.0.0:5050` via `server/.env`), with CORS configured for `*` and `Access-Control-Allow-Methods: GET,POST,PUT,DELETE,OPTIONS`. All 11 endpoints were verified directly against `SignSpeak/server/App.py`:

| # | Method & Path | Exact Request Payload | Exact Response Payload | Notes / Constraints |
|---|---|---|---|---|
| 1 | `GET /health` | None | `200`: `{ "status": "ok", "database_path": string, "counts": { "recording_sessions": number, "translations": number, "quick_phrases": number } }` | Queries SQLite counts live |
| 2 | `POST /start-recording` | Optional JSON: `{ "metadata"?: Record<string, any> }` | `200`: `{ "success": true, "session_id": string, "message": "Recording session started" }` | `session_id` is `str(int(time.time()))`; inserts row in `recording_sessions` & creates `recordings/<session_id>/` |
| 3 | `POST /process-frame` | Required JSON: `{ "frame": string (base64 or data URI), "session_id"?: string }` | `200`: `{ "success": true, "session_id": string, "frame_number": number, "letter": string \| null }` (`400` on missing/bad image) | Uses `is_blurry()`, MediaPipe Hands `(1, 21, 3)`, `preprocess_keypoints()`, and `MODEL.predict()` against 36 classes (`0-9`, `A-Z` in `label_classes.txt`) |
| 4 | `POST /stop-recording` | Required JSON: `{ "session_id": string }` | `200`: `{ "success": true, "session_id": string, "frame_count": number, "duration_seconds": number, "message": "Recording stopped successfully" }` (`400` if `session_id` missing or not in `active_recordings`) | Writes `metadata.json` and `INSERT OR REPLACE` into `recording_sessions` with `recognized_text` |
| 5 | `GET /recordings` | None | `200`: `{ "recordings": Array<{ "session_id": string, "frame_count": number, "duration_seconds"?: number, "start_time"?: number, "end_time"?: number \| null, "recognized_text"?: string, "user_metadata"?: Record<string, any>, "created_at"?: string, "incomplete"?: boolean }> }` | Ordered by `start_time DESC`, merged with disk-only folders |
| 6 | `GET /translations` | None | `200`: `{ "translations": Array<{ "id": string, "text": string, "session_id": string \| null, "source": string, "timestamp": string }> }` | Ordered by `timestamp DESC`; pre-seeded with 5 sample records |
| 7 | `POST /translations` | Required JSON: `{ "text": string, "id"?: string, "session_id"?: string \| null, "source"?: string, "timestamp"?: string }` | `201`: `{ "success": true, "translation": { "id": string, "text": string, "session_id": string \| null, "source": string, "timestamp": string } }` (`400` if `text` empty) | Inserts/replaces row in `translations` |
| 8 | `DELETE /translations` | None | `200`: `{ "success": true, "message": "Translation history cleared" }` | Deletes all rows in `translations` |
| 9 | `GET /quick-phrases` | None | `200`: `{ "quick_phrases": Array<{ "id": number, "phrase": string, "category": string, "sort_order": number }> }` | Ordered by `sort_order ASC, id ASC`; pre-seeded with 13 phrases across 5 categories (`greetings`, `courtesy`, `responses`, `assistance`, `accessibility`) |
| 10 | `GET /settings` | None | `200`: `{ "settings": { "speech_enabled": string, "auto_translate": string, "haptic_feedback": string, ... } }` | Values stored as SQLite `TEXT` (`"true"` / `"false"`) |
| 11 | `PUT /settings` | JSON key-value map, e.g. `{ "speech_enabled": "true", "auto_translate": "false", "haptic_feedback": "true" }` | `200`: `{ "settings": Record<string, string> }` | Upserts each key into `app_settings` and returns updated map |

### 1.2 Current `UI_expo` Audit & Findings
1. **Unconnected Backend Capabilities:**
   - `services/gestureService.ts` covers 7 of 11 endpoints (`startRecording`, `processFrame`, `stopRecording`, `listRecordings`, `fetchTranslations`, `saveTranslation`, `clearServerTranslations`) and omits `GET /health`, `GET /quick-phrases`, `GET /settings`, and `PUT /settings`.
   - `app/(tabs)/settings.tsx` keeps `speechEnabled`, `autoTranslate`, and `hapticFeedback` in ephemeral local `React.useState(true)` instead of syncing with `/settings`.
   - `components/QuickPhrases.tsx` hardcodes `QUICK_PHRASES` locally and is not rendered anywhere in `(tabs)/index.tsx`.
   - `app/(tabs)/history.tsx` displays `translations` only and never renders recording sessions from `GET /recordings`.
2. **Recognition & Capture Defects:**
   - `server/label_classes.txt` supports 36 alphanumeric classes (`0-9`, `A-Z`), yet `CameraWithOverlay.tsx:207` restricts output with `/^[A-Z]$/`, dropping digits `0-9`.
   - `CameraWithOverlay.tsx` uses blocking `Alert.alert` on `startRecording`/`stopRecording` failures and relies on module-level mutable `currentSession` in `gestureService.ts` rather than reactive state.
   - `(tabs)/index.tsx` calls `addTranslation(letter)` per individual stabilized letter (creating noisy single-character history records instead of saving composed words/phrases or explicit/session-completed translations).
3. **Boot, Styling & Font Issues:**
   - `app/_layout.tsx` enforces a hardcoded 3-second blocking `LoadingScreen` overlay on every boot.
   - `hooks/useCachedResources.ts` imports `@expo-google-fonts/inter` without registering Inter in `useFonts()`, instead fetching remote `Radley` `.woff2` URLs that stall `isLoadingComplete` if offline.
   - `app/(tabs)/_layout.tsx` contains a redundant `RootLayoutNav` wrapper, unused `ThemeProvider` import, and Metro logs `react-native-web` deprecation warnings (`shadow*`, `textShadow*` in `CameraWithOverlay.tsx:348`).
   - Hardcoded earthy palette (`#463f3a`, `#f4f3ee`, `#e0afa0`) in `(tabs)/index.tsx` conflicts with `constants/Colors.ts` (`#0A84FF` / `#5E5CE6`) and ignores light/dark theme switching.
4. **Missing Access Control & Navigation Structure:**
   - Root `/` redirects straight to `(tabs)` with no landing page, no authentication screens, no dashboard, no quick-phrases studio, and no profile view.

---

## 2. Target Information Architecture & Route-to-API Mapping

### 2.1 Expo Router Directory Structure
```text
UI_expo/app/
├── _layout.tsx                  # Root providers (Auth, Settings, Translation, Theme) + AuthGate
├── +not-found.tsx               # Branded 404 fallback with context-aware return link
├── (public)/                    # Unauthenticated public routes
│   ├── _layout.tsx              # Public layout (redirects signed-in users from login/register -> dashboard)
│   ├── index.tsx                # Public Landing (mapped via app/index.tsx or (public)/index.tsx)
│   ├── login.tsx                # Sign-in screen (local/demo credential verification)
│   └── register.tsx             # Account creation screen (stored locally)
└── (app)/                       # Strictly protected user workspace (AuthGate enforced)
    ├── _layout.tsx              # Auth guard + responsive shell (Sidebar on Web >=1024px, Tab bar on Mobile)
    ├── dashboard.tsx            # Command Dashboard
    ├── translator.tsx           # Live AI Translator
    ├── quick-phrases.tsx        # Quick-Phrases Studio
    ├── history.tsx              # Translation & Session History
    ├── profile.tsx              # User Profile & Local Security
    └── settings.tsx             # Settings & Backend Preferences
```
*(Root `app/index.tsx` renders the Public Landing or redirects cleanly into `/(public)` while preserving deep links.)*

### 2.2 Complete Screen-to-Flask API Mapping

| Route | Screen Name | Access | Flask API Calls (`http://localhost:5050`) | Purpose & Data Binding |
|---|---|---|---|---|
| `/` (`/(public)`) | **Public Landing** | Public | Optional non-blocking `GET /health` | Hero overview, live AI service status badge (`status: "ok"`), ASL 36-class capability preview, CTA buttons (`Sign In`, `Create Account`, or `Open Dashboard` when already authenticated). |
| `/(public)/login` | **Login** | Public (Guest-only) | None (100% client-side `AuthContext`) | Email/password validation against persisted local user registry + seeded demo account option; establishes authenticated session & redirects to intended protected route or `/(app)/dashboard`. |
| `/(public)/register` | **Register** | Public (Guest-only) | None (100% client-side `AuthContext`) | Creates local user account (`name`, `email`, `password` hashed/salted client-side, `role`, `preferredLanguage`), signs user in, and redirects to `/(app)/dashboard`. |
| `/(app)/dashboard` | **Command Dashboard** | Protected | `GET /health`<br>`GET /recordings`<br>`GET /translations`<br>`GET /quick-phrases` | System health card (`status`, SQLite table counts), KPI cards (total sessions, total translations, quick phrases), recent translations preview, recent recording sessions summary, and quick-launch actions into Translator & Quick-Phrases Studio. |
| `/(app)/translator` | **Live AI Translator** | Protected | `GET /recordings` (preflight)<br>`POST /start-recording`<br>`POST /process-frame`<br>`POST /stop-recording`<br>`POST /translations`<br>`GET /settings` | Live webcam/device camera feed, recording timer, frame-level predicted character (`[0-9A-Z]`), tunable stability debouncer, composed word/sentence buffer, TTS via `expo-speech` (honoring `speech_enabled`), auto-start/translate behavior (`auto_translate`), haptic feedback (`haptic_feedback`), and explicit/session-end persistence to `POST /translations`. |
| `/(app)/quick-phrases` | **Quick-Phrases Studio** | Protected | `GET /quick-phrases`<br>`POST /translations` | Displays all 13 backend phrases grouped/filterable by `category` (`greetings`, `courtesy`, `responses`, `assistance`, `accessibility`) + search bar; tapping a phrase speaks it via `expo-speech` and logs usage via `POST /translations` with `source: "quick_phrase"`. |
| `/(app)/history` | **Translation & Session History** | Protected | `GET /translations`<br>`DELETE /translations`<br>`GET /recordings` | Two-segment view: **Translations** (list with `source` badge, timestamp, TTS replay, copy, and `DELETE /translations` Clear All with confirmation) and **Recording Sessions** (`session_id`, `recognized_text`, `frame_count`, `duration_seconds`, `user_metadata`, `created_at`). |
| `/(app)/profile` | **Profile** | Protected | `GET /translations` & `GET /recordings` (read-only user workspace stats) | Edit local user display name, avatar initials, bio/accessibility role, view account creation date & session stats, change local password, or sign out. |
| `/(app)/settings` | **Settings** | Protected | `GET /settings`<br>`PUT /settings`<br>`GET /health` | Persisted toggles bound directly to backend `app_settings`: `speech_enabled`, `auto_translate`, `haptic_feedback` (converted `"true"`/`"false"`), plus client-side Dark/Light theme toggle, backend connection diagnostics (`GET /health`), and Help/Privacy modal sheets. |

---

## 3. Frontend-Only Authentication & Strict Route Protection

Because `SignSpeak/server/` must remain untouched (no backend auth endpoints or user tables), authentication and route protection are implemented exclusively in `UI_expo`:

### 3.1 Cross-Platform Persistence Adapter (`utils/storage.ts`)
`UI_expo/package.json` does not include `async-storage`, so we will use a zero-dependency cross-platform storage utility built on existing packages:
- **Web (`Platform.OS === 'web'`):** `window.localStorage` (with in-memory fallback for SSR/Node rendering in Expo Router).
- **iOS / Android:** JSON file persisted via `expo-file-system` (`FileSystem.documentDirectory + 'signspeak_auth.json'`).

Stored keys (scoped cleanly under `signspeak_*`):
- `signspeak_users_v1`: Array of registered local accounts (`id`, `name`, `email`, `passwordHash` using Web Crypto SHA-256 / deterministic fallback hash, `createdAt`, `avatarColor`). Includes a pre-configured demo user (`demo@signspeak.app`) documented on the Login screen for one-click evaluation.
- `signspeak_session_v1`: Active session object (`userId`, `email`, `name`, `token`, `issuedAt`, `expiresAt`).

### 3.2 Strict Route Guard Architecture (`AuthContext` + `<AuthGate>`)
```mermaid
flowchart TD
    Nav["Any Route Navigation"] --> Hydrate{"AuthContext\nhydrated?"}
    Hydrate -->|No| Splash["Render non-blocking\nminimal auth loader"]
    Hydrate -->|Yes| CheckRoute{"In (app)\nprotected group?"}
    CheckRoute -->|Yes| IsAuth{"Valid active\nsession?"}
    IsAuth -->|No| RedirectLogin["router.replace('/(public)/login?redirect=...')\n+ Block protected JSX mount"]
    IsAuth -->|Yes| RenderApp["Render Protected Screen"]
    CheckRoute -->|No| IsGuestAuthPage{"On /login or\n/register while authed?"}
    IsGuestAuthPage -->|Yes| RedirectDash["router.replace('/(app)/dashboard')"]
    IsGuestAuthPage -->|No| RenderPublic["Render Public Landing"]
```

1. **Double-Layer Protection:**
   - **Layout Guard (`app/(app)/_layout.tsx`):** Immediately returns `<Redirect href="/(public)/login" />` (or `null` while hydrating) if `!isAuthenticated` — **no protected component mounts or fires backend API calls before authentication succeeds**.
   - **Root `AuthGate` (`app/_layout.tsx`):** Watches `useSegments()` and `isAuthenticated` via `useEffect`, redirecting unauthenticated deep links (including direct browser URL navigation to `/history`, `/translator`, `/dashboard`, `/settings`, `/profile`, `/quick-phrases`) to `/(public)/login` with a `redirect` query parameter, and returning the user to their target route immediately upon login.
2. **Sign-Out Cleanup:**
   - `logout()` clears `signspeak_session_v1` from storage, resets in-memory session state, and navigates to `/(public)` so cached protected views are unmounted immediately.

---

## 4. State Management & Component Hierarchy

### 4.1 Provider Tree (`app/_layout.tsx`)
```text
GestureHandlerRootView
 └── ThemeProvider                 (Light/Dark tokens + persisted UI theme preference)
      └── AuthProvider             (Client-side users, session hydration, login/register/logout, profile update)
           └── SettingsProvider    (Hydrates & syncs GET/PUT /settings when authenticated)
                └── TranslationProvider (Hydrates GET /translations, GET /recordings, GET /quick-phrases)
                     └── AuthGate + Stack / Slot
```
*(Important: `SettingsProvider` and `TranslationProvider` only fetch backend user workspace data once `isAuthenticated === true` or on explicit demand, preventing unauthenticated network requests from protected screens.)*

### 4.2 Context Specifications

1. **`AuthContext` (`context/AuthContext.tsx`)**
   - State: `user`, `isAuthenticated`, `isHydrating`, `authError`
   - Actions: `login(email, password)`, `register({ name, email, password })`, `loginDemo()`, `logout()`, `updateProfile({ name, bio })`, `changePassword(current, next)`
2. **`SettingsContext` (`context/SettingsContext.tsx`)**
   - State: `settings: { speech_enabled: boolean; auto_translate: boolean; haptic_feedback: boolean }`, `isLoading`, `isSaving`, `health: HealthResponse | null`, `error`
   - Actions: `refreshSettings()`, `updateSetting(key, value)` (optimistic update + `PUT /settings` with rollback on error), `checkBackendHealth()` (`GET /health`)
3. **`TranslationContext` (`context/TranslationContext.tsx`)**
   - State: `translations: TranslationRecord[]`, `recordings: RecordingSession[]`, `quickPhrases: QuickPhrase[]`, `currentTranslation: string`, `isLoadingHistory`, `isLoadingPhrases`, `error`
   - Actions: `refreshAll()`, `refreshTranslations()`, `refreshRecordings()`, `refreshQuickPhrases()`, `addTranslation(text, options?: { source?: string; sessionId?: string })` (`POST /translations`), `clearHistory()` (`DELETE /translations`), `setCurrentTranslation(text)`

### 4.3 Service Layer Upgrade (`services/gestureService.ts`)
Expand `gestureService.ts` into a typed, unified API client covering all 11 endpoints with zero `Alert.alert` side effects (throwing typed `ApiError`s for UI banners/toasts to render cleanly on Web and Mobile):
- `checkHealth()` → `GET /health`
- `startRecording(metadata)` → `POST /start-recording` (optional preflight check configurable)
- `processFrame(frame, sessionId?)` → `POST /process-frame`
- `stopRecording(sessionId)` → `POST /stop-recording` (accepts explicit `sessionId` rather than relying solely on module-global state)
- `listRecordings()` → `GET /recordings`
- `fetchTranslations()` → `GET /translations`
- `saveTranslation(text, source?, sessionId?)` → `POST /translations`
- `clearServerTranslations()` → `DELETE /translations`
- `fetchQuickPhrases()` → `GET /quick-phrases`
- `fetchSettings()` → `GET /settings`
- `updateSettings(partialSettings)` → `PUT /settings`

### 4.4 Reusable UI Component Hierarchy (`components/`)
- **Design System Primitives (`components/ui/`):**
  - `AppShell.tsx` — Responsive workspace frame: fixed left navigation rail on Web (`>= 1024px`) with user badge & live backend status indicator; bottom tab bar on Mobile/narrow viewports.
  - `Card.tsx`, `Badge.tsx`, `StatusPill.tsx`, `StatCard.tsx`, `EmptyState.tsx`, `ErrorBanner.tsx`, `ConfirmModal.tsx` (replaces browser `confirm()` / native `Alert.alert` consistently across platforms).
  - `Button.tsx`, `InputField.tsx`, `ThemedText.tsx`, `ThemedView.tsx` — Updated to use unified theme tokens (`boxShadow` instead of deprecated `shadow*` / `textShadow*` props on Web).
- **Domain Feature Components (`components/features/`):**
  - `TranslatorCamera.tsx` — Refactored `CameraWithOverlay`: supports Web & Native cameras, accepts `[0-9A-Z]` (fixing the 0–9 omission), renders live stability progress bar, current detected class badge, recording timer, and clean error banner.
  - `TranslationOutputPanel.tsx` — Composed sentence display, manual edit/space/backspace/clear controls, `Speak Now` (`expo-speech`), and `Save to History` (`POST /translations`).
  - `PhraseCategoryFilter.tsx` & `PhraseCard.tsx` — Category chips (`All`, `greetings`, `courtesy`, `responses`, `assistance`, `accessibility`) + instant speech + log-to-history action.
  - `SessionCard.tsx` & `TranslationRow.tsx` — Renders `RecordingSession` metadata (`frame_count`, `duration_seconds`, `recognized_text`) and `TranslationRecord` items (`source` badge, timestamp, TTS replay).

---

## 5. UX, Theme & Performance Improvements Over Current App

1. **Cohesive Design System:** Unify `constants/Colors.ts` into an accessible high-contrast Light & Dark theme (eliminating hardcoded `#463f3a` / `#f4f3ee` mismatches), using loaded Inter fonts (`@expo-google-fonts/inter`, already installed in `package.json`) with clean system fallbacks so offline startup never hangs.
2. **Instant Boot:** Remove the artificial 3-second blocking `LoadingScreen` timeout; render immediately once `AuthContext` local hydration completes (<50ms).
3. **Zero Web Deprecation Warnings:** Replace deprecated `shadow*` / `textShadow*` styles with `boxShadow` / `textShadow` or platform-safe elevation utilities.
4. **Full 36-Class ASL Support:** Update client filter from `/^[A-Z]$/` to `/^[0-9A-Z]$/` to match `server/label_classes.txt`.
5. **Meaningful History Logging:** Save composed phrases or completed recording transcripts rather than flooding `/translations` with single letters on every frame lock.

---

## 6. Phased Implementation Plan (Awaiting Approval for Phase 2)

1. **Phase 2A — Foundation & Services:** Refactor `constants/Colors.ts`, `hooks/useCachedResources.ts`, `utils/storage.ts`, `services/gestureService.ts` (all 11 endpoints), and UI primitives (`AppShell`, `ConfirmModal`, `ErrorBanner`, `InputField`, `Card`).
2. **Phase 2B — Auth & Contexts:** Implement `AuthContext`, `SettingsContext`, `TranslationContext`, and strict `AuthGate` across `(public)` and `(app)` route groups.
3. **Phase 2C — Public & Protected Screens:** Build Public Landing, Login, Register, Command Dashboard, Live AI Translator, Quick-Phrases Studio, Translation & Session History, Profile, and Settings.
4. **Phase 2D — Verification:** Run TypeScript/Metro checks, test all 11 backend API integrations against live `http://localhost:5050`, verify unauthenticated redirect protection on every `(app)` route, and confirm clean rendering on `http://localhost:8081`.

---
*End of Phase 1 Plan. Ready to begin Phase 2 upon your confirmation.*
