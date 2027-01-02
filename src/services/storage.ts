import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import type {
  GameSaveState,
  GiftcodeDefinition,
  HeroArtOverride,
  HeroTemplate,
} from '../types/game';

const FIREBASE_CONFIG_KEY = 'htht_firebase_config_v2';
const ADMIN_EMAILS_KEY = 'htht_admin_emails_v2';
const IDB_NAME = 'htht_art_db_v2';
const IDB_STORE = 'hero_art';

export interface CloudSyncStatus {
  mode: 'FIREBASE_SYNCED' | 'LOCAL_FALLBACK';
  configured: boolean;
  userEmail: string | null;
  userUid: string | null;
  lastError: string | null;
  lastSyncedAt: number | null;
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firestoreDb: Firestore | null = null;
let currentStatus: CloudSyncStatus = {
  mode: 'LOCAL_FALLBACK',
  configured: false,
  userEmail: null,
  userUid: null,
  lastError: null,
  lastSyncedAt: null,
};

const statusListeners = new Set<(s: CloudSyncStatus) => void>();

function emitStatus(patch: Partial<CloudSyncStatus>): void {
  currentStatus = { ...currentStatus, ...patch };
  statusListeners.forEach((fn) => fn(currentStatus));
}

export function subscribeCloudStatus(fn: (s: CloudSyncStatus) => void): () => void {
  statusListeners.add(fn);
  fn(currentStatus);
  return () => {
    statusListeners.delete(fn);
  };
}

export function getStoredFirebaseConfig(): FirebaseOptions | null {
  try {
    const raw = localStorage.getItem(FIREBASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as FirebaseOptions;
      if (parsed && parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch {
    // ignore malformed local config
  }

  const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;
  const envProjectId = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
  if (envApiKey && envProjectId) {
    return {
      apiKey: envApiKey,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
      projectId: envProjectId,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
      appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
    };
  }

  return null;
}

export function saveFirebaseConfigJson(rawJson: string): { ok: boolean; message: string } {
  try {
    // Support pasting either pure JSON or `const firebaseConfig = { ... }` snippet without corrupting `https://` values
    const braceStart = rawJson.indexOf('{');
    const braceEnd = rawJson.lastIndexOf('}');
    if (braceStart === -1 || braceEnd === -1) {
      return { ok: false, message: 'Không tìm thấy đối tượng cấu hình { apiKey, projectId... }.' };
    }
    const candidate = rawJson
      .slice(braceStart, braceEnd + 1)
      .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"')
      .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
      .replace(/,\s*}/g, '}');

    const parsed = JSON.parse(candidate) as FirebaseOptions;
    if (!parsed.apiKey || !parsed.projectId) {
      return { ok: false, message: 'Cấu hình Firebase thiếu apiKey hoặc projectId.' };
    }
    localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(parsed));
    initFirebaseSafely();
    return { ok: true, message: 'Đã lưu cấu hình Firebase! Đang kích hoạt kết nối Cloud...' };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Định dạng JSON firebaseConfig không hợp lệ.',
    };
  }
}

export function clearFirebaseConfig(): void {
  localStorage.removeItem(FIREBASE_CONFIG_KEY);
  emitStatus({
    mode: 'LOCAL_FALLBACK',
    configured: false,
    lastError: null,
  });
}

export function getAdminEmails(): string[] {
  try {
    const raw = localStorage.getItem(ADMIN_EMAILS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.map((x) => String(x).toLowerCase().trim()).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function saveAdminEmails(emails: string[]): void {
  const normalized = emails.map((x) => x.toLowerCase().trim()).filter(Boolean);
  localStorage.setItem(ADMIN_EMAILS_KEY, JSON.stringify(normalized));
}

export function isEmailAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = getAdminEmails();
  return list.includes(email.toLowerCase().trim());
}

export function initFirebaseSafely(onUserChange?: (user: User | null) => void): void {
  const cfg = getStoredFirebaseConfig();
  if (!cfg) {
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      configured: false,
      lastError: null,
    });
    return;
  }

  try {
    const existing = getApps();
    firebaseApp = existing.length > 0 ? existing[0] : initializeApp(cfg);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);

    emitStatus({
      configured: true,
      mode: 'FIREBASE_SYNCED',
      lastError: null,
    });

    onAuthStateChanged(
      firebaseAuth,
      (user) => {
        emitStatus({
          userEmail: user?.email ?? null,
          userUid: user?.uid ?? null,
          mode: user ? 'FIREBASE_SYNCED' : 'LOCAL_FALLBACK',
        });
        onUserChange?.(user);
      },
      (err) => {
        emitStatus({
          mode: 'LOCAL_FALLBACK',
          lastError: `Auth fallback: ${err.message}`,
        });
      }
    );
  } catch (err) {
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      configured: false,
      lastError: err instanceof Error ? err.message : 'Không thể khởi tạo Firebase, dùng LocalStorage.',
    });
  }
}

export async function signInWithGoogleFirebase(): Promise<{
  ok: boolean;
  email?: string | null;
  message: string;
}> {
  if (!firebaseAuth) {
    initFirebaseSafely();
  }
  if (!firebaseAuth) {
    return {
      ok: false,
      message: 'Chưa cấu hình firebaseConfig. Trò chơi đang hoạt động mượt ở chế độ LocalStorage + IndexedDB.',
    };
  }

  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(firebaseAuth, provider);
    emitStatus({
      mode: 'FIREBASE_SYNCED',
      userEmail: cred.user.email,
      userUid: cred.user.uid,
      lastError: null,
    });
    return {
      ok: true,
      email: cred.user.email,
      message: `Đăng nhập thành công: ${cred.user.email ?? cred.user.uid}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Lỗi đăng nhập Google.';
    emitStatus({ mode: 'LOCAL_FALLBACK', lastError: msg });
    return {
      ok: false,
      message: `Tự động chuyển sang LocalStorage (${msg})`,
    };
  }
}

export async function signOutFirebase(): Promise<void> {
  if (!firebaseAuth) return;
  try {
    await signOut(firebaseAuth);
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      userEmail: null,
      userUid: null,
    });
  } catch {
    // safe ignore
  }
}

/**
 * Sync player save to Firestore with automatic Permission-Denied / Offline fallback
 */
export async function syncSaveToFirestoreSafely(save: GameSaveState): Promise<boolean> {
  if (!firestoreDb || !currentStatus.userUid) return false;
  try {
    const ref = doc(firestoreDb, 'htht_players', currentStatus.userUid);
    await setDoc(
      ref,
      {
        saveJson: JSON.stringify(save),
        captainName: save.captainName,
        arenaPoints: save.arena.points,
        updatedAt: Date.now(),
      },
      { merge: true }
    );

    // Also update cloud Arena leaderboard entry safely
    const arenaRef = doc(firestoreDb, 'htht_arena_leaderboard', currentStatus.userUid);
    await setDoc(
      arenaRef,
      {
        captainName: save.captainName,
        points: save.arena.points,
        updatedAt: Date.now(),
      },
      { merge: true }
    );

    emitStatus({
      mode: 'FIREBASE_SYNCED',
      lastSyncedAt: Date.now(),
      lastError: null,
    });
    return true;
  } catch (err) {
    // Gracefully catch Firestore permission-denied or network failure without crashing!
    const msg = err instanceof Error ? err.message : 'Firestore permission/network fallback';
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      lastError: `Chế độ Local an toàn (${msg})`,
    });
    return false;
  }
}

export async function loadSaveFromFirestoreSafely(): Promise<Partial<GameSaveState> | null> {
  if (!firestoreDb || !currentStatus.userUid) return null;
  try {
    const ref = doc(firestoreDb, 'htht_players', currentStatus.userUid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.saveJson === 'string') {
      return JSON.parse(data.saveJson) as Partial<GameSaveState>;
    }
    return null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Firestore read fallback';
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      lastError: `Chế độ Local an toàn (${msg})`,
    });
    return null;
  }
}

export async function fetchCloudArenaLeaderboardSafely(): Promise<
  { id: string; captainName: string; points: number }[]
> {
  if (!firestoreDb) return [];
  try {
    const q = query(
      collection(firestoreDb, 'htht_arena_leaderboard'),
      orderBy('points', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        captainName: String(data.captainName ?? 'Hải Tặc Ẩn Danh'),
        points: Number(data.points ?? 1000),
      };
    });
  } catch {
    return [];
  }
}

const LOCAL_ADMIN_POOL_CACHE_KEY = 'htht_global_admin_pool_v4';

export async function syncGlobalAdminPoolSafely(
  customHeroes: HeroTemplate[],
  customGiftcodes: GiftcodeDefinition[]
): Promise<{ syncedToCloud: boolean; message: string }> {
  const payload = {
    customHeroes,
    customGiftcodes,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(LOCAL_ADMIN_POOL_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota
  }

  if (!firestoreDb || !currentStatus.userUid) {
    return {
      syncedToCloud: false,
      message: 'Đã lưu Kho Tướng & Giftcode Admin vào bộ nhớ Local an toàn.',
    };
  }

  try {
    const ref = doc(firestoreDb, 'htht_global_config', 'admin_pool_v4');
    await setDoc(ref, payload, { merge: true });
    return {
      syncedToCloud: true,
      message: 'Đã đồng bộ Kho Tướng & Giftcode Admin lên Firebase Cloud!',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Permission Denied';
    emitStatus({
      mode: 'LOCAL_FALLBACK',
      lastError: `Admin Pool Local Fallback (${msg})`,
    });
    return {
      syncedToCloud: false,
      message: 'Firestore giới hạn quyền ghi — đã tự động lưu Kho Admin vào LocalStorage.',
    };
  }
}

export async function fetchGlobalAdminPoolSafely(): Promise<{
  customHeroes: HeroTemplate[];
  customGiftcodes: GiftcodeDefinition[];
} | null> {
  if (firestoreDb) {
    try {
      const ref = doc(firestoreDb, 'htht_global_config', 'admin_pool_v4');
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        return {
          customHeroes: Array.isArray(data.customHeroes) ? (data.customHeroes as HeroTemplate[]) : [],
          customGiftcodes: Array.isArray(data.customGiftcodes)
            ? (data.customGiftcodes as GiftcodeDefinition[])
            : [],
        };
      }
    } catch {
      // gracefully fall through to local cache
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_ADMIN_POOL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      customHeroes: Array.isArray(parsed.customHeroes) ? parsed.customHeroes : [],
      customGiftcodes: Array.isArray(parsed.customGiftcodes) ? parsed.customGiftcodes : [],
    };
  } catch {
    return null;
  }
}

// ==================== INDEXEDDB LARGE HERO ART STORAGE ====================

function openArtDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'heroId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IDB open error'));
  });
}

const LOCAL_ART_OVERRIDES_KEY = 'htht_apk_art_mapping_v1';

function readLocalStorageArtMap(): Record<string, HeroArtOverride> {
  try {
    const raw = localStorage.getItem(LOCAL_ART_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, HeroArtOverride>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalStorageArtMap(map: Record<string, HeroArtOverride>): void {
  try {
    // Store URL/path-based mappings compactly in localStorage (skip huge base64 blobs >120KB so quota stays safe)
    const compact: Record<string, HeroArtOverride> = {};
    for (const [k, v] of Object.entries(map)) {
      const approxLen =
        (v.avatarUrl?.length ?? 0) +
        (v.battleSpriteUrl?.length ?? 0) +
        (v.cutInUrl?.length ?? 0);
      if (approxLen < 120_000) {
        compact[k] = v;
      }
    }
    localStorage.setItem(LOCAL_ART_OVERRIDES_KEY, JSON.stringify(compact));
  } catch {
    // ignore quota
  }
}

export async function loadAllHeroArtOverrides(): Promise<Record<string, HeroArtOverride>> {
  const localMap = readLocalStorageArtMap();
  try {
    const db = await openArtDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result ?? []) as HeroArtOverride[];
        const map: Record<string, HeroArtOverride> = { ...localMap };
        for (const item of list) {
          map[item.heroId] = item;
        }
        resolve(map);
      };
      req.onerror = () => resolve(localMap);
    });
  } catch {
    return localMap;
  }
}

export async function saveHeroArtOverride(entry: HeroArtOverride): Promise<void> {
  const nextLocal = { ...readLocalStorageArtMap(), [entry.heroId]: entry };
  writeLocalStorageArtMap(nextLocal);

  try {
    const db = await openArtDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // fallback ignore if IDB blocked
  }

  // Also attempt cloud metadata sync if URL-based or moderately sized
  if (firestoreDb && currentStatus.userUid) {
    try {
      const ref = doc(firestoreDb, 'htht_hero_art', entry.heroId);
      await setDoc(ref, entry, { merge: true });
    } catch {
      // safe fallback
    }
  }
}

export async function deleteHeroArtOverride(heroId: string): Promise<void> {
  const nextLocal = { ...readLocalStorageArtMap() };
  delete nextLocal[heroId];
  writeLocalStorageArtMap(nextLocal);

  try {
    const db = await openArtDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(heroId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
}

/**
 * Compress uploaded transparent PNG/WebP file while preserving 100% alpha transparency!
 */
export function compressTransparentImageFile(
  file: File,
  maxDimension = 512
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDimension || h > maxDimension) {
          if (w >= h) {
            h = Math.round((h * maxDimension) / w);
            w = maxDimension;
          } else {
            w = Math.round((w * maxDimension) / h);
            h = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        // Prefer WebP (supports alpha transparency at ~25% of PNG file size), fallback to PNG
        let dataUrl = canvas.toDataURL('image/webp', 0.88);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/png');
        }
        resolve(dataUrl);
      };
      img.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Lỗi đọc file.'));
    reader.readAsDataURL(file);
  });
}
