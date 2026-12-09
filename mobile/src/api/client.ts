import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const TOKEN_KEY = "veggies_auth_token";
const API_URL_KEY = "veggies_api_url";

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Constants.expoConfig?.extra?.apiUrl as string | undefined) ||
  "https://veggies-five.vercel.app";

let cachedBaseUrl: string = DEFAULT_API_URL.replace(/\/+$/, "");
let cachedToken: string | null = null;

export async function initApiClient(): Promise<{ baseUrl: string; token: string | null }> {
  const [savedUrl, savedToken] = await Promise.all([
    AsyncStorage.getItem(API_URL_KEY),
    AsyncStorage.getItem(TOKEN_KEY),
  ]);
  if (savedUrl && savedUrl.trim()) {
    cachedBaseUrl = savedUrl.trim().replace(/\/+$/, "");
  }
  cachedToken = savedToken;
  return { baseUrl: cachedBaseUrl, token: cachedToken };
}

export function getApiBaseUrl(): string {
  return cachedBaseUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = url.trim().replace(/\/+$/, "");
  cachedBaseUrl = normalized || DEFAULT_API_URL;
  await AsyncStorage.setItem(API_URL_KEY, cachedBaseUrl);
  return cachedBaseUrl;
}

export async function setAuthToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

export function getAuthToken(): string | null {
  return cachedToken;
}

export function resolveImageUrl(path?: string | null): string {
  if (!path) return `${cachedBaseUrl}/images/logo.png`;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `${cachedBaseUrl}${clean}`;
}

export async function apiFetch<T = Record<string, unknown>>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const url = path.startsWith("http") ? path : `${cachedBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (cachedToken) {
    headers["Authorization"] = `Bearer ${cachedToken}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}
