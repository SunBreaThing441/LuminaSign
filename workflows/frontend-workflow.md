# Frontend Workflow (`UI_expo`)

The frontend is an Expo Router / React Native application targeting Web, iOS, and Android (`SignSpeak/UI_expo`). On web, it serves at `http://localhost:8081` and communicates with the Flask API configured in `services/gestureService.ts`.

## Key Modules

- `app/index.tsx` — Redirects root `/` to `/(tabs)`
- `app/(tabs)/_layout.tsx` — Loads cached resources/fonts and renders the tab navigator (`Translate`, `History`, `Settings`)
- `app/(tabs)/index.tsx` — Translate screen with `CameraWithOverlay`, `AnimatedTranslation`, and letter debouncer
- `app/(tabs)/history.tsx` — Displays `TranslationHistory` and clear-history action backed by `TranslationContext`
- `app/(tabs)/settings.tsx` — Local UI switches for Dark Mode, Speech Output, Auto-Translate, and Haptic Feedback
- `context/TranslationContext.tsx` — Loads initial translations from `GET /translations`, persists `addTranslation()` via `POST /translations`, and clears via `DELETE /translations`
- `services/gestureService.ts` — Selects `SERVER_URL` (`http://localhost:5050` on web/iOS, `http://10.0.2.2:5050` on Android emulator) and wraps all REST calls

## Frontend Execution Flow

```mermaid
flowchart TD
    Start["App Boot (app/index.tsx)"] --> Tabs["Tab Layout (/(tabs)/_layout.tsx)"]
    Tabs --> LoadHist["TranslationProvider mount\nGET /translations"]
    LoadHist -->|Success| Hydrate["Hydrate History tab\nwith migrated/saved translations"]
    LoadHist -->|Offline fallback| EmptyHist["Keep empty state\nand warn in console"]

    Tabs --> TranslateTab["Translate Screen (/(tabs)/index.tsx)"]
    TranslateTab --> CamPerm{"Camera permission\ngranted?"}
    CamPerm -->|No| ReqPerm["Show Grant Permission prompt"]
    CamPerm -->|Yes| ToggleRec["User toggles recording"]

    ToggleRec -->|Start| CheckSrv["GET /recordings\n(connection check)"]
    CheckSrv --> StartRec["POST /start-recording\nStore active currentSession"]
    StartRec --> Loop["Every 500ms: takePictureAsync(quality=0.5, base64=true)"]
    Loop --> PostFrame["POST /process-frame"]
    PostFrame --> ValidAZ{"Single char A-Z?"}
    ValidAZ -->|Yes| Debounce["Stability counter == 5 frames\nLock letter, append output,\naddTranslation() -> POST /translations"]
    ValidAZ -->|No / Null| GapCheck["Increment gap counter\n(12 silent frames -> append space)"]
    Debounce --> Loop
    GapCheck --> Loop

    ToggleRec -->|Stop| StopRec["Clear interval & POST /stop-recording"]
```

## History & Translation Persistence Flow

1. When `TranslationProvider` mounts, it calls `fetchTranslations()` (`GET http://localhost:5050/translations`) so sample migrated entries and previous translations appear immediately on the **History** tab (`http://localhost:8081/history`).
2. When `handleTextRecognized(letter)` locks a letter after `STABILITY_FRAMES = 5` matching frames, it updates `currentTranslation` and calls `addTranslation(letter)`.
3. `addTranslation` updates React state optimistically and calls `saveTranslation(text)` (`POST /translations`), reconciling the returned server `id` and `timestamp`.
4. Pressing **Clear History** on `history.tsx` calls `clearHistory()`, clearing local state and sending `DELETE /translations` to the backend.
