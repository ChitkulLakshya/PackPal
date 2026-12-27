import { useQueries } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Bus, Car, Leaf, Loader2, LocateFixed, Plane, Route, Timer, TrainFront, Wallet } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import Reveal from "@/components/motion/Reveal";
import PageHeader from "@/components/PageHeader";
import PlaceSearch from "@/components/PlaceSearch";
import StopList from "@/components/StopList";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import WeatherIcon from "@/components/WeatherIcon";
import { useTripWeather } from "@/hooks/useTripWeather";
import { shiftDay, today } from "@/lib/dates";
import { currentPosition, placeAt, planLeg, searchPlaces, type Place } from "@/lib/geo";
import { newId } from "@/lib/ids";
import { readJson, writeJson } from "@/lib/storage";
import { best, compareModes, formatHours, formatRupees, type Mode } from "@/lib/transport";
import type { Stop } from "@/lib/types";
import { cn } from "@/lib/utils";

const TripMap = lazy(() => import("@/components/TripMap"));

const MODE_INFO: Record<Mode, { label: string; icon: typeof Plane }> = {
  flight: { label: "Fly", icon: Plane },
  train: { label: "Train", icon: TrainFront },
  bus: { label: "Bus", icon: Bus },
  drive: { label: "Drive", icon: Car },
};
const DRAFT = "packpal:route";
const MAX_STOPS = 10;

const isStop = (s: unknown): s is Stop => !!s && typeof s === "object" && typeof (s as Stop).name === "string" && typeof (s as Stop).lat === "number" && typeof (s as Stop).lon === "number";
const loadDraft = (): Stop[] => {
  const saved = readJson(DRAFT);
  return Array.isArray(saved) ? saved.filter(isStop) : [];
};

const TripPlanner = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [stops, setStops] = useState<Stop[]>(loadDraft);
  const [locating, setLocating] = useState(false);

  useEffect(() => { writeJson(DRAFT, stops); }, [stops]);

  const toStop = (place: Place): Stop => ({ id: newId(), name: place.name, country: place.country, lat: place.lat, lon: place.lon });
  const add = (place: Place, first = false) => {
    if (stops.length >= MAX_STOPS) {
      toast.error(`A route can have up to ${MAX_STOPS} stops`);
      return;
    }
    setStops((s) => (first ? [toStop(place), ...s] : [...s, toStop(place)]));
  };

  // Old links to /destination?dest=Paris land here.
  const wanted = params.get("dest");
  useEffect(() => {
    if (!wanted) return;
    setParams({}, { replace: true });
    searchPlaces(wanted.split(",")[0]).then(([place]) => { if (place) setStops([toStop(place)]); }).catch(() => undefined);
  }, [wanted, setParams]);

  const locate = async () => {
    setLocating(true);
    try {
      add(await placeAt(await currentPosition()), true);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setLocating(false);
    }
  };

  const located = stops as (Stop & { lat: number; lon: number })[];
  const pairs = located.slice(1).map((to, i) => [located[i], to] as const);
  const queries = useQueries({
    queries: pairs.map(([from, to]) => ({
      queryKey: ["leg", from.lat, from.lon, to.lat, to.lon],
      queryFn: ({ signal }: { signal: AbortSignal }) => planLeg(from, to, signal),
      staleTime: Infinity,
    })),
  });
  const loading = queries.some((q) => q.isPending);
  const failed = queries.some((q) => q.data?.failed);
  const legs = queries.flatMap((q) => q.data ?? []);
  const legKey = legs.map((l) => l.path.length + l.airKm).join();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- useQueries returns new arrays on every render
  const mapLegs = useMemo(() => legs.map((l) => ({ path: l.path, flight: !l.road })), [legKey]);
  const options = loading ? [] : compareModes(legs);
  const fastest = best(options, (o) => o.hours);
  const cheapest = best(options, (o) => o.cost[0]);
  const greenest = best(options, (o) => o.co2);
  const weather = useTripWeather(stops, today(), shiftDay(today(), 4));

  return (
    <div className="container px-4 py-12">
      <PageHeader title="Route planner">Add your stops, compare ways to travel and see the weather at each one.</PageHeader>
      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-5">
          <div className="space-y-3 rounded-2xl border border-border bg-card p-5">
            <Label htmlFor="stop-search" className="text-base font-semibold">Stops</Label>
            <PlaceSearch id="stop-search" onSelect={(p) => add(p)} placeholder={stops.length ? "Add the next stop" : "Where do you start?"} />
            <Button variant="outline" className="w-full" onClick={() => void locate()} disabled={locating}>{locating ? <Loader2 className="animate-spin" /> : <LocateFixed />} Start from my location</Button>
            <StopList stops={stops} onChange={setStops} />
            {stops.length > 1 && <Button variant="ghost" size="sm" onClick={() => setStops([])}>Clear route</Button>}
          </div>
          {stops.length > 0 && (
            <Button variant="hero" size="lg" className="w-full" onClick={() => navigate("/new-trip", { state: { stops } })}>Make a packing list <ArrowRight /></Button>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-border shadow-sm">
            <Suspense fallback={<div className="h-[420px] animate-pulse bg-muted" />}><TripMap stops={stops} legs={mapLegs} className="h-[420px]" /></Suspense>
          </div>

          {stops.length < 2 ? (
            <p className="flex items-center gap-3 rounded-2xl bg-muted p-6 text-muted-foreground"><Route className="h-6 w-6 shrink-0 text-brand" /> Add at least two stops to compare flying, trains, buses and driving.</p>
          ) : loading ? (
            <p className="flex items-center gap-3 rounded-2xl bg-muted p-6" role="status"><Loader2 className="h-5 w-5 animate-spin text-brand" /> Working out the route…</p>
          ) : (
            <section>
              <h2 className="text-2xl font-bold">Ways to get there</h2>
              <p className="mt-1 text-muted-foreground">
                {Math.round(legs.reduce((sum, l) => sum + l.airKm, 0)).toLocaleString("en-IN")} km as the crow flies.
                {failed ? " The road service is not reachable, so only flights are shown." : legs.some((l) => !l.road) ? " Part of this route has no road, so you need to fly." : ""}
              </p>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {options.map((o, i) => {
                  const { label, icon: Icon } = MODE_INFO[o.mode];
                  const wins = [o.mode === fastest && "Fastest", o.mode === cheapest && "Cheapest", o.mode === greenest && "Lowest CO₂"].filter(Boolean);
                  return (
                    <motion.li key={o.mode} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className={cn("rounded-2xl border bg-card p-5", wins.length ? "border-meter/60" : "border-border")}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-lg font-bold"><Icon className="h-5 w-5 text-brand" /> {label}</h3>
                        {wins.length > 0 && <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">{wins.join(", ")}</span>}
                      </div>
                      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                        <dt className="flex items-center gap-2 text-muted-foreground"><Timer className="h-4 w-4" /> Time</dt><dd className="text-right font-medium">{formatHours(o.hours)}</dd>
                        <dt className="flex items-center gap-2 text-muted-foreground"><Wallet className="h-4 w-4" /> Cost each</dt><dd className="text-right font-medium">{formatRupees(o.cost[0])} – {formatRupees(o.cost[1])}</dd>
                        <dt className="flex items-center gap-2 text-muted-foreground"><Leaf className="h-4 w-4" /> CO₂ each</dt><dd className="text-right font-medium">{Math.round(o.co2).toLocaleString("en-IN")} kg</dd>
                      </dl>
                    </motion.li>
                  );
                })}
              </ul>
              <p className="mt-3 text-sm text-muted-foreground">Rough estimates from distance, not live prices.</p>
            </section>
          )}

          {weather.data && (
            <section>
              <h2 className="mb-4 text-2xl font-bold">Weather over the next days</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {weather.data.stops.map((stop, i) => (
                  <Reveal key={`${stop.name}-${i}`} className="rounded-2xl border border-border bg-card p-5">
                    <h3 className="font-bold">{stop.name}</h3>
                    <ul className="mt-3 grid grid-cols-5 text-center text-sm">
                      {stop.days.slice(0, 5).map((d) => (
                        <li key={d.date} className="space-y-1.5">
                          <p className="text-xs text-muted-foreground">{new Date(`${d.date}T12:00`).toLocaleDateString(undefined, { weekday: "short" })}</p>
                          <WeatherIcon code={d.code} className="mx-auto h-6 w-6" />
                          <p><span className="font-semibold">{Math.round(d.max)}°</span> <span className="text-muted-foreground">{Math.round(d.min)}°</span></p>
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                ))}
              </div>
            </section>
          )}
          {weather.isError && <p className="rounded-2xl bg-muted p-5 text-muted-foreground">The weather service is not reachable right now.</p>}
        </div>
      </div>
    </div>
  );
};

export default TripPlanner;
