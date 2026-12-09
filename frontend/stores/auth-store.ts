import { create } from "zustand";
import { clearStoredSession, readSession, writeSession } from "../services/session-storage";

interface AuthState {
  accessToken: string | null;
  email: string | null;
  isHydrated: boolean;
  hydrationError: string | null;
  initializeSession: () => Promise<void>;
  setSession: (accessToken: string, email: string) => Promise<void>;
  clearSession: () => Promise<void>;
}

let hydrationPromise: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  accessToken: null,
  email: null,
  isHydrated: false,
  hydrationError: null,
  initializeSession: () => {
    if (!hydrationPromise) {
      hydrationPromise = readSession()
        .then((session) => set({
          accessToken: session?.accessToken ?? null,
          email: session?.email ?? null,
          isHydrated: true,
          hydrationError: null
        }))
        .catch((error: unknown) => {
          hydrationPromise = null;
          set({
            isHydrated: true,
            hydrationError: error instanceof Error ? error.message : "Could not restore your sign-in session."
          });
        });
    }
    return hydrationPromise;
  },
  setSession: async (accessToken, email) => {
    await writeSession({ accessToken, email });
    set({ accessToken, email, isHydrated: true, hydrationError: null });
  },
  clearSession: async () => {
    await clearStoredSession();
    set({ accessToken: null, email: null, isHydrated: true, hydrationError: null });
  }
}));
