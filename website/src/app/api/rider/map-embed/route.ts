import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat") || 17.4948);
  const lng = Number(req.nextUrl.searchParams.get("lng") || 78.3996);
  const token = (process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "").trim();

  if (!token) {
    const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.015},${lat - 0.015},${lng + 0.015},${lat + 0.015}&layer=mapnik&marker=${lat},${lng}`;
    const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;"><iframe src="${osmUrl}" style="width:100vw;height:100vh;border:0;"></iframe></body></html>`;
    return new NextResponse(html, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    });
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.css" rel="stylesheet" />
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.3.0/mapbox-gl.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #EAF7E9; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    mapboxgl.accessToken = ${JSON.stringify(token)};
    var map = new mapboxgl.Map({
      container: 'map',
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [${lng}, ${lat}],
      zoom: 13
    });
    map.addControl(new mapboxgl.NavigationControl(), 'top-right');
    new mapboxgl.Marker({ color: '#E78A2D' })
      .setLngLat([78.3996, 17.4948])
      .setPopup(new mapboxgl.Popup().setText('The Veggies Central Hub (Pickup)'))
      .addTo(map);
    new mapboxgl.Marker({ color: '#087C2C' })
      .setLngLat([${lng}, ${lat}])
      .setPopup(new mapboxgl.Popup().setText('Your Live Location'))
      .addTo(map);
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
