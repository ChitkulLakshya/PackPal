import { AnimatePresence, motion } from "framer-motion";
import { Backpack, CloudSun, ListChecks, ListTodo, MapPin, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import BagsTab from "@/components/trip/BagsTab";
import EditTripDialog from "@/components/trip/EditTripDialog";
import PackTab, { type PackMode } from "@/components/trip/PackTab";
import PrintList from "@/components/trip/PrintList";
import ReviewDialog from "@/components/trip/ReviewDialog";
import TasksTab from "@/components/trip/TasksTab";
import SyncBadge from "@/components/layout/SyncBadge";
import TripActions from "@/components/trip/TripActions";
import WeatherTab from "@/components/trip/WeatherTab";
import { useTripWeather } from "@/hooks/useTripWeather";
import { autoAssign, bagLoad, bagWarnings } from "@/lib/baggage";
import { tripTypeInfo } from "@/lib/constants";
import { countdownLabel, formatRange, tripPhase } from "@/lib/dates";
import { tripTitle } from "@/lib/exporters";
import { buildHistory } from "@/lib/insights";
import { generatePackingList, planChanges } from "@/lib/packingEngine";
import { defaultTasks } from "@/lib/timeline";
import { updateTrip, useTrip, useTrips } from "@/lib/tripStore";
import type { Trip } from "@/lib/types";
import { chooseSource } from "@/lib/weather";
import NotFound from "./NotFound";

const TABS = ["pack", "bags", "weather", "todo"] as const;
type Tab = (typeof TABS)[number];
const WEATHER_MAX_AGE = 6 * 60 * 60 * 1000;

const weatherIsOld = (trip: Trip): boolean => {
  if (tripPhase(trip) === "past") return false;
  if (!trip.weather) return true;
  const forecastReady = trip.weather.source === "climate" && chooseSource(trip.startDate, trip.endDate).source === "forecast";
  return forecastReady || (trip.weather.source === "forecast" && Date.now() - Date.parse(trip.weather.fetchedAt) > WEATHER_MAX_AGE);
};

const TripView = ({ trip }: { trip: Trip }) => {
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.find((t) => t === params.get("tab")) ?? "pack";
  const phase = tripPhase(trip);
  const [mode, setMode] = useState<PackMode>(() => (phase === "ongoing" && trip.items.some((i) => i.packed) ? "home" : "out"));
  const [editing, setEditing] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const trips = useTrips();
  const history = useMemo(() => buildHistory(trips.filter((t) => t.id !== trip.id)), [trips, trip.id]);

  // The plan as it was when suggestions were last dealt with. Anything newer is offered as a change.
  const [baseline, setBaseline] = useState(trip);
  const changes = useMemo(
    () => (trip.items.length ? planChanges(baseline, trip, trip.items, history) : { add: [], resize: [] }),
    [baseline, trip, history]
  );
  // Each traveller gets their own copy of an item; name it once.
  const changeNames = [...new Set([...changes.add.map((i) => i.name), ...changes.resize.map((r) => `${r.name} ×${r.to}`)])];

  const [wantsWeather, setWantsWeather] = useState(() => weatherIsOld(trip));
  const weather = useTripWeather(wantsWeather || weatherIsOld(trip) ? trip.stops : [], trip.startDate, trip.endDate);
  const fresh = weather.data;
  useEffect(() => {
    if (!fresh || fresh.fetchedAt <= (trip.weather?.fetchedAt ?? "")) return;
    updateTrip(trip.id, { weather: fresh });
    setWantsWeather(false);
  }, [fresh, trip.id, trip.weather?.fetchedAt]);
  const { refetch } = weather;
  const refreshWeather = useCallback(() => {
    setWantsWeather(true);
    void refetch();
  }, [refetch]);

  const applyChanges = () => {
    updateTrip(trip.id, (t) => {
      const sizes = new Map(changes.resize.map((r) => [r.id, r.to]));
      // Place only the new items; the rest may have been arranged by hand.
      const added = new Map(autoAssign({ bags: t.bags, items: [...t.items, ...changes.add] }).map((i) => [i.id, i.bagId]));
      return {
        items: [
          ...t.items.map((i) => (sizes.has(i.id) ? { ...i, qty: sizes.get(i.id)!, packed: false } : i)),
          ...changes.add.map((i) => ({ ...i, bagId: added.get(i.id) ?? null })),
        ],
      };
    });
    setBaseline(trip);
    toast.success("List updated");
  };

  const makeList = () => {
    const { items } = generatePackingList(trip, history);
    updateTrip(trip.id, (t) => ({ items: autoAssign({ bags: t.bags, items }), tasks: t.tasks.length ? t.tasks : defaultTasks(t) }));
    setBaseline(trip);
  };

  const problems = bagWarnings(trip).filter((w) => w.severity === "blocker").length + trip.bags.filter((b) => bagLoad(b, trip.items).over).length;
  const openTasks = trip.tasks.filter((t) => !t.done).length;

  return (
    <>
      <div className="no-print container px-4 py-10">
        <motion.header initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <p className="font-medium text-brand">{countdownLabel(trip)}</p>
            <h1 className="mt-1 text-4xl font-bold sm:text-5xl">{tripTitle(trip)}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
              <span>{formatRange(trip.startDate, trip.endDate)}</span>
              <span>{tripTypeInfo(trip.tripType).emoji} {tripTypeInfo(trip.tripType).label}</span>
              {trip.weather && <button type="button" className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline" onClick={() => setParams({ tab: "weather" }, { replace: true })}><CloudSun className="h-4 w-4" /> {Math.round(trip.weather.min)} to {Math.round(trip.weather.max)}°C</button>}
              {trip.stops.some((s) => s.country) && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {[...new Set(trip.stops.map((s) => s.country).filter(Boolean))].join(", ")}</span>}
            </p>
          </div>
          <TripActions trip={trip} onEdit={() => setEditing(true)} />
        </motion.header>

        {phase === "past" && !trip.reviewedAt && trip.items.some((i) => i.packed) && (
          <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-primary p-5 text-primary-foreground">
            <p className="min-w-60 flex-1 text-lg font-semibold">Welcome back! What did you never use, and what did you miss?</p>
            <Button className="bg-primary-foreground text-primary hover:bg-primary-foreground/90" onClick={() => setReviewing(true)}>Review this trip</Button>
          </div>
        )}

        <AnimatePresence>
          {changeNames.length > 0 && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
              <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-secondary/50 bg-secondary/10 p-5">
                <Sparkles className="h-6 w-6 shrink-0 text-secondary" />
                <p className="min-w-60 flex-1"><strong className="block">The plan or the weather changed</strong>{changeNames.slice(0, 6).join(", ")}{changeNames.length > 6 && ` and ${changeNames.length - 6} more`}</p>
                <div className="flex gap-1"><Button onClick={applyChanges}>Update list</Button><Button variant="ghost" size="icon" aria-label="Keep my list as it is" onClick={() => setBaseline(trip)}><X /></Button></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Tabs value={tab} onValueChange={(value) => setParams(value === "pack" ? {} : { tab: value }, { replace: true })}>
          <TabsList className="mb-6 grid h-auto w-full grid-cols-4 sm:inline-grid sm:w-auto">
            <TabsTrigger value="pack" className="gap-2 py-2.5 sm:px-6"><ListChecks className="h-4 w-4" /><span>Pack</span></TabsTrigger>
            <TabsTrigger value="bags" className="gap-2 py-2.5 sm:px-6"><Backpack className="h-4 w-4" /><span>Bags</span>{problems > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-destructive px-1 text-xs font-bold text-destructive-foreground" aria-label={`${problems} to fix`}>{problems}</span>}</TabsTrigger>
            <TabsTrigger value="weather" className="gap-2 py-2.5 sm:px-6"><CloudSun className="hidden h-4 w-4 sm:block" /><span>Weather</span></TabsTrigger>
            <TabsTrigger value="todo" className="gap-2 py-2.5 sm:px-6"><ListTodo className="h-4 w-4" /><span>To-do</span>{openTasks > 0 && <span className="hidden text-xs text-muted-foreground sm:inline">{openTasks}</span>}</TabsTrigger>
          </TabsList>
          <TabsContent value="pack">
            {trip.items.length === 0 && (
              <div className="mb-5 rounded-2xl border-2 border-dashed border-border p-10 text-center">
                <p className="text-lg font-semibold">This trip has no list yet</p>
                <Button className="mt-4" onClick={makeList}><Sparkles /> Make one for me</Button>
              </div>
            )}
            <PackTab trip={trip} mode={mode} onMode={setMode} />
          </TabsContent>
          <TabsContent value="bags"><BagsTab trip={trip} /></TabsContent>
          <TabsContent value="weather"><WeatherTab trip={trip} loading={weather.isFetching} failed={weather.isError} onRefresh={refreshWeather} /></TabsContent>
          <TabsContent value="todo"><TasksTab trip={trip} /></TabsContent>
        </Tabs>
        <p className="mt-8"><SyncBadge /></p>
      </div>
      <PrintList trip={trip} />
      {editing && <EditTripDialog trip={trip} onClose={() => setEditing(false)} />}
      {reviewing && <ReviewDialog trip={trip} onClose={() => setReviewing(false)} />}
    </>
  );
};

const TripPage = () => {
  const { id } = useParams();
  const trip = useTrip(id);
  return trip ? <TripView key={trip.id} trip={trip} /> : <NotFound />;
};

export default TripPage;
