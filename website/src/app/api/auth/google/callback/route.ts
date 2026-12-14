import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>THE VEGGIES — Google Sign-In</title>
</head>
<body style="font-family: Arial, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #f6fbef; color: #28630e; margin: 0;">
  <p>Completing Google sign-in...</p>
  <script>
    (function () {
      var hash = window.location.hash ? window.location.hash.substring(1) : "";
      var params = new URLSearchParams(hash);
      var accessToken = params.get("access_token");
      var state = params.get("state") || "";
      var err = new URLSearchParams(window.location.search).get("error") || params.get("error");

      if (state === "mobile") {
        if (accessToken) {
          window.location.replace("theveggies://auth/google?access_token=" + encodeURIComponent(accessToken));
          return;
        }
        window.location.replace("theveggies://auth/google" + (err ? "?error=" + encodeURIComponent(err) : ""));
        return;
      }

      if (accessToken) {
        if (window.opener && !window.opener.closed) {
          window.opener.postMessage(
            { type: "GOOGLE_OAUTH_TOKEN", accessToken: accessToken },
            window.location.origin
          );
          window.close();
          return;
        }
        window.location.replace("/login?google_access_token=" + encodeURIComponent(accessToken));
        return;
      }
      window.location.replace("/login" + (err ? "?google_error=" + encodeURIComponent(err) : ""));
    })();
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
