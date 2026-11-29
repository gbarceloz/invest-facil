import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { StateStorage } from "zustand/middleware";

const isWeb = Platform.OS === "web";

function webStorage(): Storage | null {
  if (typeof globalThis.localStorage === "undefined") return null;
  return globalThis.localStorage;
}

/**
 * Persistência de sessão.
 *
 * Nativo: SecureStore (Android Keystore / iOS Keychain).
 * Web: localStorage apenas para desenvolvimento visual; o app oficial é mobile.
 */
export const secureStorage: StateStorage = {
  getItem: async (name) => {
    try {
      if (isWeb) return webStorage()?.getItem(name) ?? null;
      return await SecureStore.getItemAsync(name);
    } catch {
      return null;
    }
  },
  setItem: async (name, value) => {
    try {
      if (isWeb) {
        webStorage()?.setItem(name, value);
        return;
      }
      await SecureStore.setItemAsync(name, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    } catch {
      // Falha de persistência não pode derrubar a sessão em memória.
    }
  },
  removeItem: async (name) => {
    try {
      if (isWeb) {
        webStorage()?.removeItem(name);
        return;
      }
      await SecureStore.deleteItemAsync(name);
    } catch {
      // idem
    }
  },
};
