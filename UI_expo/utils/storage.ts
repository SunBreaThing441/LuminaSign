import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';

const memoryFallback = new Map<string, string>();
const NATIVE_STORE_FILE = FileSystem.documentDirectory
  ? `${FileSystem.documentDirectory}luminasign_store.json`
  : null;

async function readNativeMap(): Promise<Record<string, string>> {
  if (!NATIVE_STORE_FILE) {
    return Object.fromEntries(memoryFallback.entries());
  }
  try {
    const info = await FileSystem.getInfoAsync(NATIVE_STORE_FILE);
    if (!info.exists) {
      return {};
    }
    const raw = await FileSystem.readAsStringAsync(NATIVE_STORE_FILE);
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

async function writeNativeMap(map: Record<string, string>): Promise<void> {
  if (!NATIVE_STORE_FILE) {
    memoryFallback.clear();
    for (const [k, v] of Object.entries(map)) {
      memoryFallback.set(k, v);
    }
    return;
  }
  await FileSystem.writeAsStringAsync(NATIVE_STORE_FILE, JSON.stringify(map));
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          return window.localStorage.getItem(key);
        } catch {
          return memoryFallback.get(key) ?? null;
        }
      }
      return memoryFallback.get(key) ?? null;
    }

    const map = await readNativeMap();
    return map[key] ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.setItem(key, value);
          return;
        } catch {
          memoryFallback.set(key, value);
          return;
        }
      }
      memoryFallback.set(key, value);
      return;
    }

    const map = await readNativeMap();
    map[key] = value;
    await writeNativeMap(map);
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        try {
          window.localStorage.removeItem(key);
          return;
        } catch {
          memoryFallback.delete(key);
          return;
        }
      }
      memoryFallback.delete(key);
      return;
    }

    const map = await readNativeMap();
    delete map[key];
    await writeNativeMap(map);
  },
};
