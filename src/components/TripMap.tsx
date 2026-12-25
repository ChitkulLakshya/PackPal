import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import type { LatLng } from "@/lib/geo";
import type { Stop } from "@/lib/types";

const pin = (label: string) => L.divIcon({ className: "", html: `<div class="trip-pin" style="width:30px;height:30px">${label}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] });

const FitView = ({ points }: { points: LatLng[] }) => {
  const map = useMap();
  const key = JSON.stringify(points);

  useEffect(() => {
    const target: LatLng[] = JSON.parse(key);
    if (target.length === 1) map.setView(target[0], 9);
    else if (target.length > 1) map.fitBounds(L.latLngBounds(target), { padding: [48, 48], maxZoom: 11 });
  }, [key, map]);

  useEffect(() => {
    // Leaflet measures itself once, so tell it when the layout changes.
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
};

export interface MapLeg {
  path: LatLng[];
  flight: boolean;
}

const TripMap = ({ stops, legs = [], className = "h-80" }: { stops: Stop[]; legs?: MapLeg[]; className?: string }) => {
  // Crossing the date line, the next stop may be drawn at 190° instead of -170° so the route stays in one piece.
  const placed = useMemo(() => {
    const located = stops.filter((s): s is Stop & { lat: number; lon: number } => s.lat !== null && s.lon !== null);
    let previous: number | null = null;
    return located.map((stop) => {
      const lon: number = previous === null ? stop.lon : stop.lon + 360 * Math.round((previous - stop.lon) / 360);
      previous = lon;
      return { ...stop, lon };
    });
  }, [stops]);
  const lines = useMemo(
    () =>
      legs.map((leg, i) => {
        const shift = placed[i] && leg.path[0] ? 360 * Math.round((placed[i].lon - leg.path[0][1]) / 360) : 0;
        return { ...leg, path: leg.path.map(([lat, lon]): LatLng => [lat, lon + shift]) };
      }),
    [legs, placed]
  );
  const points = useMemo<LatLng[]>(() => {
    const ends = placed.map((s): LatLng => [s.lat, s.lon]);
    // A curved flight can bulge past its end points, so keep the whole line in view.
    return [...ends, ...lines.filter((l) => l.flight).flatMap((l) => l.path)];
  }, [placed, lines]);

  return (
    <div className={`isolate overflow-hidden ${className}`}>
      <MapContainer center={points[0] ?? [22, 60]} zoom={points.length ? 6 : 2} minZoom={2} worldCopyJump className="h-full w-full" aria-label="Map of your stops">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19} />
        {lines.map((leg, i) => (
          <Polyline key={i} positions={leg.path} pathOptions={{ color: "hsl(199 89% 42%)", weight: 4, opacity: 0.9, dashArray: leg.flight ? "8 10" : undefined }} />
        ))}
        {placed.map((stop, i) => (
          <Marker key={stop.id} position={[stop.lat, stop.lon]} icon={pin(String(i + 1))} title={stop.name}>
            <Popup>{stop.name}</Popup>
          </Marker>
        ))}
        <FitView points={points} />
      </MapContainer>
    </div>
  );
};

export default TripMap;
