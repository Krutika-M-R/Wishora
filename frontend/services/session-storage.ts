import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const SESSION_KEY = "wishora.auth-session";

export type StoredSession = {
  accessToken: string;
  email: string;
};

function isStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Record<string, unknown>;
  return typeof session.accessToken === "string"
    && session.accessToken.length > 0
    && typeof session.email === "string"
    && session.email.length > 0;
}

export async function readSession(): Promise<StoredSession | null> {
  const saved = Platform.OS === "web"
    ? globalThis.localStorage.getItem(SESSION_KEY)
    : await SecureStore.getItemAsync(SESSION_KEY);
  if (!saved) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch (error) {
    await clearStoredSession();
    throw new Error("Saved sign-in information was invalid and has been cleared.", { cause: error });
  }
  if (!isStoredSession(parsed)) {
    await clearStoredSession();
    throw new Error("Saved sign-in information was incomplete and has been cleared.");
  }
  return parsed;
}

export async function writeSession(session: StoredSession): Promise<void> {
  const serialized = JSON.stringify(session);
  if (Platform.OS === "web") {
    globalThis.localStorage.setItem(SESSION_KEY, serialized);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, serialized);
}

export async function clearStoredSession(): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage.removeItem(SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
