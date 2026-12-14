import * as WebBrowser from "expo-web-browser";
import { apiFetch, getApiBaseUrl } from "../api/client";
import { UserSession } from "../types";

WebBrowser.maybeCompleteAuthSession();

const GOOGLE_WEB_CLIENT_ID =
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ||
  "147530967987-6unspp4td8nd6hadq33p3tshd0ji1l2v.apps.googleusercontent.com";

export function useGoogleAuth() {
  const signInWithGoogle = async (): Promise<{ token?: string; user: UserSession } | null> => {
    const baseUrl = getApiBaseUrl().replace(/\/+$/, "");
    const redirectUri = `${baseUrl}/api/auth/google/callback`;
    const scope = encodeURIComponent("openid email profile");

    const authUrl =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(GOOGLE_WEB_CLIENT_ID)}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=token` +
      `&scope=${scope}` +
      `&state=mobile` +
      `&prompt=select_account`;

    const result = await WebBrowser.openAuthSessionAsync(
      authUrl,
      "theveggies://auth/google"
    );

    if (result.type === "success" && result.url) {
      const queryPart = result.url.split("?")[1] || "";
      const params = new URLSearchParams(queryPart);
      const err = params.get("error");
      if (err) {
        throw new Error(`Google sign-in error: ${err}`);
      }
      const accessToken = params.get("access_token");
      if (!accessToken) {
        throw new Error("Google access token not received.");
      }

      const data = await apiFetch<{ ok: boolean; token?: string; user: UserSession }>(
        "/api/auth/google",
        {
          method: "POST",
          body: JSON.stringify({ accessToken }),
        }
      );
      return data;
    }

    return null;
  };

  return { googleRequest: true, signInWithGoogle };
}
