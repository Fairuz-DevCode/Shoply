import { Platform } from 'react-native';

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'shoply_auth_token',
  AUTH_USER: 'shoply_auth_user',
} as const;

type AsyncStorageLike = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const memoryStore = new Map<string, string>();

let nativeAsyncStorage: AsyncStorageLike | null | undefined;

const getNativeAsyncStorage = (): AsyncStorageLike | null => {
  if (nativeAsyncStorage !== undefined) {
    return nativeAsyncStorage;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@react-native-async-storage/async-storage');
    nativeAsyncStorage = mod?.default ?? mod ?? null;
  } catch {
    nativeAsyncStorage = null;
  }
  return nativeAsyncStorage ?? null;
};

const hasWebLocalStorage = (): boolean => {
  try {
    return Platform.OS === 'web' && typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
};

export const storage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (hasWebLocalStorage()) {
        return window.localStorage.getItem(key);
      }
      const asyncStorage = getNativeAsyncStorage();
      if (asyncStorage) {
        return await asyncStorage.getItem(key);
      }
    } catch {
      // Fallback to in-memory store
    }
    return memoryStore.get(key) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    memoryStore.set(key, value);
    try {
      if (hasWebLocalStorage()) {
        window.localStorage.setItem(key, value);
        return;
      }
      const asyncStorage = getNativeAsyncStorage();
      if (asyncStorage) {
        await asyncStorage.setItem(key, value);
      }
    } catch {
      // In-memory store already updated
    }
  },

  async removeItem(key: string): Promise<void> {
    memoryStore.delete(key);
    try {
      if (hasWebLocalStorage()) {
        window.localStorage.removeItem(key);
        return;
      }
      const asyncStorage = getNativeAsyncStorage();
      if (asyncStorage) {
        await asyncStorage.removeItem(key);
      }
    } catch {
      // In-memory store already cleared
    }
  },

  async getJson<T>(key: string): Promise<T | null> {
    const raw = await this.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },

  async setJson<T>(key: string, value: T): Promise<void> {
    await this.setItem(key, JSON.stringify(value));
  },
};
