import * as WebBrowser from "expo-web-browser";
import * as Google from "expo-auth-session/providers/google";
import { apiFetch } from "../api/client";
import { UserSession } from "../types";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  "147530967987-6unspp4td8nd6hadq33p3tshd0ji1l2v.apps.googleusercontent.com";

export function useGoogleAuth() {
  const [request, , promptAsync] = Google.useAuthRequest({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || GOOGLE_WEB_CLIENT_ID,
  });

  const signInWithGoogle = async (): Promise<{ token?: string; user: UserSession } | null> => {
    const result = await promptAsync();
    if (result.type === "success" && result.authentication?.accessToken) {
      const data = await apiFetch<{ ok: boolean; token?: string; user: UserSession }>(
        "/api/auth/google",
        {
          method: "POST",
          body: JSON.stringify({ accessToken: result.authentication.accessToken }),
        }
      );
      return data;
    }
    return null;
  };

  return { request, signInWithGoogle };
}
