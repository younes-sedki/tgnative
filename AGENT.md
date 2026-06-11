# TeleDrive — Agent Briefing

> **Your job**: Build the complete TeleDrive React Native app from scratch. Everything you need is in this document. No decisions left open — just code.

---

## 1. Concept

TeleDrive is a Google Drive clone where **Telegram Saved Messages is the storage backend**. Every uploaded file is sent as a Telegram document to the user's own "Saved Messages" chat. The message caption holds a JSON metadata object. The app reads, writes, and indexes those messages to simulate a full file system with folders, search, and preview.

---

## 2. Tech Stack (non-negotiable)

| Concern | Library | Notes |
|---|---|---|
| Framework | Expo SDK 51+ (bare workflow) | NOT managed workflow — GramJS needs Node polyfills |
| Telegram | `telegram` (GramJS) | MTProto, no bot token needed — user-level auth |
| Styling | NativeWind v4 | Tailwind classes in RN |
| Components | Gluestack UI v2 | Built on NativeWind |
| Menus | Zeego | Native iOS UIMenu context menus |
| Bottom sheets | `@gorhom/bottom-sheet` | Upload panel, file options |
| State | Zustand | No Redux |
| Local DB | expo-sqlite | File index + folder tree cache |
| Fast KV | react-native-mmkv | Session string, settings |
| File picker | expo-document-picker + expo-image-picker | Any file or photo |
| Preview | expo-av (video/audio), react-native-pdf, Image (photos) | In-app preview |
| Navigation | Expo Router (file-based) | |
| Icons | `@expo/vector-icons` | SF Symbols style for iOS |

---

## 3. Project Structure

```
teledrive/
├── app/
│   ├── (auth)/
│   │   ├── login.tsx           # Phone number entry
│   │   └── verify.tsx          # OTP code entry
│   ├── (drive)/
│   │   ├── _layout.tsx         # Tab / stack layout for drive
│   │   ├── index.tsx           # Root folder view
│   │   ├── folder/[id].tsx     # Dynamic folder view
│   │   ├── preview/[msgId].tsx # File preview screen
│   │   └── search.tsx          # Search screen
│   └── _layout.tsx             # Root layout (auth guard)
│
├── services/
│   ├── telegram.ts             # GramJS singleton client
│   ├── teleStore.ts            # upload / download / delete / list
│   ├── metadataManager.ts      # SQLite CRUD + sync logic
│   └── sessionStore.ts         # MMKV-backed session string
│
├── stores/
│   ├── driveStore.ts           # Zustand: file list, current folder, loading states
│   └── authStore.ts            # Zustand: auth status, phone, session
│
├── components/
│   ├── FileGrid.tsx            # Grid layout of FileCard items
│   ├── FileCard.tsx            # Single file/folder card with long-press context menu
│   ├── UploadFAB.tsx           # Floating action button → bottom sheet with upload options
│   ├── FolderBreadcrumb.tsx    # Path bar: Home / Work / Finance
│   ├── EmptyState.tsx          # Empty folder illustration + CTA
│   └── SyncStatus.tsx          # Top bar sync indicator
│
├── constants/
│   └── metadata.ts             # TD metadata schema + helper functions
│
├── hooks/
│   ├── useFolder.ts            # Load folder contents from SQLite + trigger TG sync
│   └── useUpload.ts            # Upload queue logic with FloodWait retry
│
├── tailwind.config.js
├── app.json
├── eas.json
├── ExportOptions.plist         # For sideload IPA build
└── .github/
    └── workflows/
        └── sideload-ipa.yml    # GitHub Actions IPA build
```

---

## 4. Metadata Schema

Every Telegram message caption follows this exact format. The `#TD` prefix is mandatory — it's used for server-side filtering via `client.iterMessages('me', { search: '#TD' })`.

```json
"#TD {\"v\":1,\"app\":\"teledrive\",\"name\":\"Q3 Report.pdf\",\"mime\":\"application/pdf\",\"size\":204800,\"folder\":\"/Work/Finance\",\"tags\":[\"report\",\"2024\"],\"uploaded\":1718000000}"
```

TypeScript interface:

```typescript
// constants/metadata.ts
export interface TDMeta {
  v: number;           // schema version, always 1
  app: 'teledrive';    // sentinel
  name: string;        // display filename
  mime: string;        // MIME type
  size: number;        // bytes
  folder: string;      // virtual path e.g. "/Work/Finance"
  tags: string[];      // user tags
  uploaded: number;    // unix timestamp
}

export function parseMeta(caption: string): TDMeta | null {
  try {
    const json = caption.replace('#TD ', '');
    const meta = JSON.parse(json);
    if (meta.app === 'teledrive') return meta as TDMeta;
    return null;
  } catch {
    return null;
  }
}

export function serializeMeta(meta: TDMeta): string {
  return `#TD ${JSON.stringify(meta)}`;
}
```

---

## 5. Telegram Client (GramJS)

```typescript
// services/telegram.ts
import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { sessionStore } from './sessionStore';

const API_ID = Number(process.env.EXPO_PUBLIC_TG_API_ID);
const API_HASH = process.env.EXPO_PUBLIC_TG_API_HASH!;

let _client: TelegramClient | null = null;

export async function getClient(): Promise<TelegramClient> {
  if (_client?.connected) return _client;

  const saved = sessionStore.get('session') ?? '';
  const session = new StringSession(saved);

  _client = new TelegramClient(session, API_ID, API_HASH, {
    connectionRetries: 5,
  });

  await _client.connect();
  sessionStore.set('session', _client.session.save() as string);
  return _client;
}
```

> **Important**: `API_ID` and `API_HASH` come from https://my.telegram.org — user-level credentials, NOT a bot token.

---

## 6. Session Store (MMKV)

```typescript
// services/sessionStore.ts
import { MMKV } from 'react-native-mmkv';

const storage = new MMKV({ id: 'teledrive-session' });

export const sessionStore = {
  get: (key: string) => storage.getString(key) ?? null,
  set: (key: string, value: string) => storage.set(key, value),
  delete: (key: string) => storage.delete(key),
};
```

---

## 7. Upload Service

```typescript
// services/teleStore.ts
import { getClient } from './telegram';
import { CustomFile } from 'telegram/client/uploads';
import { serializeMeta, TDMeta } from '../constants/metadata';

export interface TDFile {
  name: string;
  mime: string;
  size: number;
  folder: string;
  tags?: string[];
  localUri: string;
}

export async function uploadFile(file: TDFile): Promise<number> {
  const client = await getClient();

  const blob = await fetch(file.localUri).then(r => r.blob());
  const buffer = await blob.arrayBuffer();

  const uploaded = await client.uploadFile({
    file: new CustomFile(file.name, file.size, file.localUri, Buffer.from(buffer)),
    workers: 4,
  });

  const meta: TDMeta = {
    v: 1,
    app: 'teledrive',
    name: file.name,
    mime: file.mime,
    size: file.size,
    folder: file.folder,
    tags: file.tags ?? [],
    uploaded: Math.floor(Date.now() / 1000),
  };

  const result = await client.sendFile('me', {
    file: uploaded,
    caption: serializeMeta(meta),
    forceDocument: true,
  });

  return result.id; // message ID = primary key for this file
}
```

---

## 8. List Folder

```typescript
// services/teleStore.ts (continued)
import { parseMeta, TDMeta } from '../constants/metadata';

export interface TDEntry {
  msgId: number;
  meta: TDMeta;
}

export async function listFolder(folderPath: string): Promise<TDEntry[]> {
  const client = await getClient();
  const entries: TDEntry[] = [];

  for await (const msg of client.iterMessages('me', {
    search: '#TD',
    limit: 200,
  })) {
    const meta = parseMeta(msg.message ?? '');
    if (meta && meta.folder === folderPath) {
      entries.push({ msgId: msg.id, meta });
    }
  }

  return entries;
}
```

---

## 9. Delete + Rename

```typescript
// Delete
export async function deleteFile(msgId: number): Promise<void> {
  const client = await getClient();
  await client.deleteMessages('me', [msgId], { revoke: true });
}

// Rename / Move — edit the message caption with updated metadata
export async function updateMeta(msgId: number, patch: Partial<TDMeta>): Promise<void> {
  const client = await getClient();
  const [msg] = await client.getMessages('me', { ids: [msgId] });
  const existing = parseMeta(msg.message ?? '');
  if (!existing) return;

  const updated = { ...existing, ...patch };
  await client.editMessage('me', {
    message: msgId,
    text: serializeMeta(updated),
  });
}
```

---

## 10. SQLite Schema

```sql
CREATE TABLE IF NOT EXISTS files (
  msg_id   INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  mime     TEXT,
  size     INTEGER,
  folder   TEXT NOT NULL DEFAULT '/',
  tags     TEXT DEFAULT '[]',   -- JSON array as string
  uploaded INTEGER
);

CREATE INDEX IF NOT EXISTS idx_folder   ON files(folder);
CREATE INDEX IF NOT EXISTS idx_name     ON files(name);
CREATE INDEX IF NOT EXISTS idx_uploaded ON files(uploaded DESC);
```

**Sync strategy**: On app launch, run a full `iterMessages` sweep → upsert into SQLite. After that, all browsing queries SQLite only. Uploads write to SQLite immediately after the TG call succeeds. Never wait for next sync.

---

## 11. Zustand Stores

```typescript
// stores/driveStore.ts
import { create } from 'zustand';
import { TDEntry } from '../services/teleStore';

interface DriveState {
  currentFolder: string;
  files: TDEntry[];
  loading: boolean;
  syncing: boolean;
  setFolder: (path: string) => void;
  setFiles: (files: TDEntry[]) => void;
  setLoading: (v: boolean) => void;
  setSyncing: (v: boolean) => void;
}

export const useDriveStore = create<DriveState>((set) => ({
  currentFolder: '/',
  files: [],
  loading: false,
  syncing: false,
  setFolder: (path) => set({ currentFolder: path }),
  setFiles: (files) => set({ files }),
  setLoading: (loading) => set({ loading }),
  setSyncing: (syncing) => set({ syncing }),
}));
```

```typescript
// stores/authStore.ts
import { create } from 'zustand';

interface AuthState {
  isAuthed: boolean;
  phone: string;
  setAuthed: (v: boolean) => void;
  setPhone: (v: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthed: false,
  phone: '',
  setAuthed: (isAuthed) => set({ isAuthed }),
  setPhone: (phone) => set({ phone }),
}));
```

---

## 12. Auth Flow (GramJS)

```typescript
// app/(auth)/login.tsx — simplified flow
import { getClient } from '../../services/telegram';

async function startAuth(phone: string, onCode: () => Promise<string>) {
  const client = await getClient();
  await client.start({
    phoneNumber: phone,
    phoneCode: onCode,        // callback that resolves with the OTP the user entered
    onError: (err) => console.error(err),
  });
}
```

- `login.tsx`: text input for phone number → calls `startAuth`, waits for OTP callback
- `verify.tsx`: text input for OTP code → resolves the `phoneCode` promise → on success, set `isAuthed = true` in authStore and navigate to `/(drive)/`

---

## 13. UI Design Spec

**Aesthetic**: Dark, minimal, cloud/storage product feel. Think iCloud meets Telegram dark mode.

| Token | Value |
|---|---|
| Background | `#0F0F0F` |
| Surface | `#1A1A1A` |
| Border | `#2A2A2A` |
| Accent (Telegram blue) | `#2AABEE` |
| Text primary | `#FFFFFF` |
| Text secondary | `#8B8B8B` |
| Danger | `#FF453A` |
| Success | `#32D74B` |

**Typography**: System font (SF Pro on iOS). Use font weights aggressively: 700 for headings, 400 for body, 300 for captions.

**Layout rules**:
- File grid: 2 columns on phone, each card has icon/thumbnail + name + size
- Folders shown first, then files, both sorted alphabetically
- Breadcrumb bar fixed at top of drive screens
- FAB (upload button) bottom-right, `@gorhom/bottom-sheet` slides up with 3 options: Upload File, Upload Photo, New Folder
- Context menu on long-press (Zeego): Download, Rename, Move, Delete
- Empty state: centered icon + "No files here yet" + "Upload your first file" button

---

## 14. Screen List

| Screen | Route | Description |
|---|---|---|
| Login | `/login` | Phone number entry + country code picker |
| Verify | `/verify` | OTP 5-digit input with auto-advance |
| Root Drive | `/(drive)/` | Contents of `/` folder |
| Folder | `/(drive)/folder/[id]` | `id` is base64-encoded folder path |
| Preview | `/(drive)/preview/[msgId]` | Full-screen file preview |
| Search | `/(drive)/search` | Search input → SQLite LIKE query |

---

## 15. app.json

```json
{
  "expo": {
    "name": "TeleDrive",
    "slug": "teledrive",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "dark",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#0F0F0F"
    },
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "com.teledrive.app",
      "infoPlist": {
        "NSPhotoLibraryUsageDescription": "TeleDrive needs photo access to upload images.",
        "NSPhotoLibraryAddUsageDescription": "TeleDrive needs access to save files.",
        "NSDocumentsFolderUsageDescription": "TeleDrive needs access to upload files."
      }
    },
    "android": {
      "package": "com.teledrive.app",
      "permissions": ["READ_EXTERNAL_STORAGE", "WRITE_EXTERNAL_STORAGE"]
    },
    "plugins": [
      "expo-router",
      "expo-document-picker",
      ["expo-image-picker", {
        "photosPermission": "TeleDrive needs access to upload photos."
      }]
    ]
  }
}
```

---

## 16. eas.json

```json
{
  "cli": {
    "version": ">= 7.0.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "sideload": {
      "ios": {
        "simulator": false,
        "buildConfiguration": "Release",
        "credentialsSource": "local"
      }
    },
    "production": {
      "ios": {
        "credentialsSource": "remote"
      }
    }
  }
}
```

---

## 17. GitHub Actions — Sideload IPA

> **Signing strategy**: No P12 certificate needed. The workflow builds an unsigned IPA. Sideloadly on your machine re-signs it with your free Apple ID before installing on device.

```yaml
# .github/workflows/sideload-ipa.yml
name: Build sideload IPA

on:
  workflow_dispatch:

jobs:
  build:
    runs-on: macos-latest

    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node 20
        uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm

      - name: Install dependencies
        run: npm ci

      - name: Install EAS CLI
        run: npm install -g eas-cli

      - name: Prebuild Expo
        run: npx expo prebuild --platform ios --clean

      - name: Build unsigned archive
        run: |
          cd ios
          xcodebuild \
            -workspace *.xcworkspace \
            -scheme "$(ls -d *.xcworkspace | sed 's/.xcworkspace//')" \
            -configuration Release \
            -sdk iphoneos \
            -archivePath $RUNNER_TEMP/app.xcarchive \
            CODE_SIGN_IDENTITY="" \
            CODE_SIGNING_REQUIRED=NO \
            CODE_SIGNING_ALLOWED=NO \
            archive

      - name: Export unsigned IPA
        run: |
          xcodebuild -exportArchive \
            -archivePath $RUNNER_TEMP/app.xcarchive \
            -exportPath $RUNNER_TEMP/ipa \
            -exportOptionsPlist ExportOptions.plist

      - name: Upload IPA artifact
        uses: actions/upload-artifact@v4
        with:
          name: TeleDrive-sideload
          path: ${{ runner.temp }}/ipa/*.ipa
          retention-days: 30
```

**No GitHub secrets needed.** Zero configuration required beyond pushing the code.

---

## 18. ExportOptions.plist (project root)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>ad-hoc</string>
  <key>compileBitcode</key>
  <false/>
  <key>signingStyle</key>
  <string>manual</string>
  <key>stripSwiftSymbols</key>
  <true/>
  <key>thinning</key>
  <string>&lt;none&gt;</string>
</dict>
</plist>
```

---

## 19. Sideload Installation Steps (for the developer)

1. Go to **GitHub → Actions → Build sideload IPA → Run workflow**
2. Wait ~15 min for the build to finish
3. Download the `.ipa` artifact from the run summary
4. Open **Sideloadly** (Windows or Mac)
5. Plug in iPhone, drag the `.ipa` into Sideloadly
6. Enter your Apple ID (free account is fine)
7. Click **Start** — Sideloadly signs and installs it

> **Note**: Free Apple ID apps expire every **7 days**. Just re-run Sideloadly with the same IPA to refresh. No need to rebuild from GitHub every time.

---

## 20. Environment Variables

Create `.env` in project root (never commit this file):

```env
EXPO_PUBLIC_TG_API_ID=your_api_id
EXPO_PUBLIC_TG_API_HASH=your_api_hash
```

Get both values at **https://my.telegram.org** → API development tools → create app.
These are the only two values needed for the entire project.

---

## 21. Known Constraints & Gotchas

| Issue | Solution |
|---|---|
| GramJS needs Node polyfills in bare Expo | Use `metro-config` shim for `crypto`, `Buffer`, `stream`. Install `rn-nodeify` or configure Metro manually. |
| `FloodWaitError` on bulk upload | Catch it in `uploadFile`, wait `error.seconds` before retrying. |
| TG search can lag after upload | Always write to SQLite immediately after TG upload — don't wait for next sync to reflect in UI. |
| Session string security | Store in MMKV (encrypted storage), never AsyncStorage. |
| 2 GB file cap | Enforce on the client before attempting upload. Show error toast if file exceeds 2 GB. |
| Sideloaded IPA expires every 7 days | Re-sideload with Sideloadly using the same `.ipa` — no rebuild needed. Paid $99/yr Apple account gives 1-year validity. |
| expo-sqlite in bare workflow | Use `expo-sqlite/next` API (Expo SDK 51+). |

---

## 22. package.json (key deps)

```json
{
  "dependencies": {
    "expo": "~51.0.0",
    "expo-router": "~3.5.0",
    "expo-document-picker": "~12.0.0",
    "expo-image-picker": "~15.0.0",
    "expo-sqlite": "~14.0.0",
    "expo-av": "~14.0.0",
    "expo-file-system": "~17.0.0",
    "telegram": "^2.22.2",
    "react-native-mmkv": "^3.0.0",
    "zustand": "^4.5.0",
    "nativewind": "^4.0.0",
    "@gluestack-ui/themed": "^1.1.0",
    "zeego": "^2.0.0",
    "@gorhom/bottom-sheet": "^4.6.0",
    "react-native-pdf": "^6.7.0",
    "@expo/vector-icons": "^14.0.0",
    "react-native-reanimated": "~3.10.0",
    "react-native-gesture-handler": "~2.16.0",
    "react-native-safe-area-context": "4.10.0",
    "react-native-screens": "3.31.0"
  },
  "devDependencies": {
    "tailwindcss": "^3.4.0",
    "@babel/core": "^7.24.0",
    "typescript": "^5.4.0"
  }
}
```

---

## 23. Feature Checklist (v1 scope)

- [ ] Phone + OTP auth via GramJS `client.start()`
- [ ] Session persistence in MMKV
- [ ] Root folder view (`/`)
- [ ] Nested folder navigation
- [ ] Upload file (any type via document picker)
- [ ] Upload photo (image picker)
- [ ] Create new folder (creates a synthetic metadata entry with `mime: "folder"`)
- [ ] Download file to device
- [ ] Delete file (TG message delete + SQLite remove)
- [ ] Rename file (edit TG caption + SQLite update)
- [ ] Move file to another folder (edit caption `folder` field)
- [ ] Search by filename (SQLite `LIKE`)
- [ ] In-app preview: images, video, audio, PDF
- [ ] Background sync on app foreground
- [ ] Upload progress indicator

---

*End of briefing. Build the full project from this spec.*
