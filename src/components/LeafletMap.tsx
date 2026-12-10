import { useEffect, useRef } from "react";
import L from "leaflet";
import type { LatLng } from "../lib/types";

export interface MapPin {
  id: string;
  coords: LatLng;
  label: string;
  hue: number;
  unlocked: boolean;
  onClick?: () => void;
}

export function LeafletMap({
  center,
  campus,
  radiusCenter,
  pins,
}: {
  center: LatLng;
  campus: LatLng;
  radiusCenter: LatLng;
  pins: MapPin[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    const map = L.map(ref.current, { zoomControl: true, attributionControl: true }).setView(
      [center.lat, center.lng],
      14
    );
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [center.lat, center.lng]);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    // 500 m unlock radius around the reference point
    L.circle([radiusCenter.lat, radiusCenter.lng], {
      radius: 500,
      color: "#0033A0",
      weight: 1.5,
      fillColor: "#0033A0",
      fillOpacity: 0.07,
      dashArray: "4 4",
    }).addTo(layer);

    // campus marker
    L.marker([campus.lat, campus.lng], { icon: campusIcon() })
      .bindTooltip("Campus", { permanent: false })
      .addTo(layer);

    // user pins
    pins.forEach((p) => {
      const m = L.marker([p.coords.lat, p.coords.lng], { icon: pinIcon(p.hue, p.unlocked) })
        .bindTooltip(`${p.label}${p.unlocked ? "" : " 🔒"}`, { direction: "top" })
        .addTo(layer);
      if (p.onClick) m.on("click", p.onClick);
    });
  }, [pins, campus.lat, campus.lng, radiusCenter.lat, radiusCenter.lng]);

  return <div ref={ref} className="h-full w-full" />;
}

function pinIcon(hue: number, unlocked: boolean) {
  const color = unlocked ? `hsl(${hue} 70% 50%)` : "#94a3b8";
  const opacity = unlocked ? 1 : 0.55;
  return L.divIcon({
    className: "",
    html: `<div style="opacity:${opacity}"><div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:2.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,.3)"></div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
  });
}

function campusIcon() {
  return L.divIcon({
    className: "",
    html: `<div style="display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#0033A0;color:white;font-weight:800;font-size:11px;border:2px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35)">TEC</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}
