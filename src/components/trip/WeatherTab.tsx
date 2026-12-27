import { Droplets, RefreshCw, Shirt, Snowflake, Sun, Thermometer, Wind } from "lucide-react";
import Reveal from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import WeatherIcon from "@/components/WeatherIcon";
import { formatDay } from "@/lib/dates";
import { wearOn } from "@/lib/outfits";
import type { Trip } from "@/lib/types";
import { describeWeather } from "@/lib/weather";

interface WeatherTabProps {
  trip: Trip;
  loading: boolean;
  failed: boolean;
  onRefresh: () => void;
}

const WeatherTab = ({ trip, loading, failed, onRefresh }: WeatherTabProps) => {
  const w = trip.weather;
  if (!w) {
    const unplaced = trip.stops.every((s) => s.lat === null);
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center">
        <p className="text-lg font-semibold">{loading ? "Checking the weather…" : unplaced ? "We do not know where this is yet" : "No weather yet"}</p>
        <p className="mt-1 text-muted-foreground">{unplaced ? "Open Edit trip and pick the destination from the list." : failed ? "The weather service is not reachable right now." : ""}</p>
        {!unplaced && !loading && <Button className="mt-5" variant="outline" onClick={onRefresh}><RefreshCw /> Try again</Button>}
      </div>
    );
  }
  const facts = [
    { icon: Thermometer, label: "Temperature", value: `${Math.round(w.min)} to ${Math.round(w.max)}°C` },
    w.snowyDays > 0 ? { icon: Snowflake, label: "Snow", value: `${w.snowyDays} ${w.snowyDays === 1 ? "day" : "days"}` } : { icon: Droplets, label: "Rain", value: w.rainyDays ? `${w.rainyDays} ${w.rainyDays === 1 ? "day" : "days"}` : "None expected" },
    { icon: Wind, label: "Strongest wind", value: `${Math.round(w.windMax)} km/h` },
    ...(w.uvMax !== null ? [{ icon: Sun, label: "UV index", value: `Up to ${Math.round(w.uvMax)}` }] : []),
  ];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-muted-foreground">{w.source === "forecast" ? "From the forecast, which reaches 16 days ahead." : "Your trip is too far away to forecast, so this is what the same dates were like last year. It updates by itself when the forecast is ready."}</p>
        <Button variant="outline" size="sm" onClick={onRefresh} disabled={loading}><RefreshCw className={loading ? "animate-spin" : ""} /> Refresh</Button>
      </div>
      {failed && <p role="alert" className="rounded-xl bg-warning/10 p-4 text-sm font-medium text-warning">Could not refresh. This is the weather from {new Date(w.fetchedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.</p>}
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {facts.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-5"><dt className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="h-4 w-4 text-brand" /> {label}</dt><dd className="mt-1 text-xl font-bold">{value}</dd></div>
        ))}
      </dl>
      {w.stops.map((stop, i) => (
        <Reveal key={`${stop.name}-${i}`}>
          <h2 className="mb-3 text-xl font-bold">{stop.name}</h2>
          <ul className="flex gap-3 overflow-x-auto pb-3">
            {stop.days.map((d) => {
              const wear = wearOn(d, trip.items);
              return (
                <li key={d.date} className="w-44 shrink-0 rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{formatDay(d.date, "EEE d")}</p>
                      <p><span className="text-lg font-bold">{Math.round(d.max)}°</span> <span className="text-muted-foreground">{Math.round(d.min)}°</span></p>
                    </div>
                    <WeatherIcon code={d.code} className="h-8 w-8" />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{d.rain > 0 ? `${d.rain} mm${d.rainChance !== null ? `, ${d.rainChance}%` : ""}` : describeWeather(d.code).label}</p>
                  {wear.length > 0 && (
                    <div className="mt-3 border-t border-border pt-3 text-sm">
                      <p className="mb-1 flex items-center gap-1.5 font-semibold"><Shirt className="h-4 w-4 text-brand" /> Wear</p>
                      <ul className="space-y-0.5 leading-snug text-muted-foreground">{wear.map((name) => <li key={name}>{name}</li>)}</ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Reveal>
      ))}
    </div>
  );
};

export default WeatherTab;
