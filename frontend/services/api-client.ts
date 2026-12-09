import { useAuthStore } from "../stores/auth-store";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";

export interface ApiEnvelope<T> {
  success: boolean;
  data: T | null;
  error: null | { code: string; message: string };
}

export async function apiClient<T>(path: string, init?: RequestInit): Promise<ApiEnvelope<T>> {
  const token = useAuthStore.getState().accessToken;
  const response = await fetch(`${API_URL}/api/v1${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers
    }
  });
  if (response.status === 204) {
    return { success: true, data: null, error: null };
  }
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok) throw new Error(payload.error?.message ?? "Request failed");
  return payload;
}
