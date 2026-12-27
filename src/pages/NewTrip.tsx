import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CloudSun, Loader2, Minus, Plus, Sparkles, X } from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import CountUp from "@/components/motion/CountUp";
import PageHeader from "@/components/PageHeader";
import PlaceSearch from "@/components/PlaceSearch";
import StopList from "@/components/StopList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useTripWeather } from "@/hooks/useTripWeather";
import { autoAssign, bagLoad, formatWeight, itemWeight } from "@/lib/baggage";
import { ACTIVITIES, BAG_TYPES, TRIP_TYPES, categoryInfo } from "@/lib/constants";
import { createBag, createTrip } from "@/lib/createTrip";
import { isDay, shiftDay, today, tripLength } from "@/lib/dates";
import type { Place } from "@/lib/geo";
import { newId } from "@/lib/ids";
import { buildHistory } from "@/lib/insights";
import { generatePackingList } from "@/lib/packingEngine";
import { TEMPLATES } from "@/lib/templates";
import { addTrip, useTrips } from "@/lib/tripStore";
import type { ActivityId, BagType, Stop, TripType } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAX_TRAVELLERS = 6;
const MAX_LENGTH = 180;

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
    <h2 className="mb-4 text-xl font-bold">{title}</h2>
    {children}
  </section>
);

const Chip = ({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) => (
  <motion.button type="button" whileTap={{ scale: 0.95 }} aria-pressed={selected} onClick={onClick} className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors [&_svg]:h-4 [&_svg]:w-4", selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-muted")}>
    {children}
  </motion.button>
);

const Toggle = ({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (value: boolean) => void }) => (
  <div className="flex items-center justify-between gap-4">
    <div><Label htmlFor={id} className="text-base">{label}</Label><p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p></div>
    <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-hint`} />
  </div>
);

const NewTrip = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const template = TEMPLATES.find((t) => t.id === params.get("template"));
  const planned = (location.state as { stops?: Stop[] } | null)?.stops;
  const trips = useTrips();
  const history = useMemo(() => buildHistory(trips), [trips]);

  const [stops, setStops] = useState<Stop[]>(planned ?? []);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [tripType, setTripType] = useState<TripType>(template?.tripType ?? "leisure");
  const [activities, setActivities] = useState<ActivityId[]>(template?.activities ?? []);
  const [travellers, setTravellers] = useState([{ id: newId(), name: "" }]);
  const [international, setInternational] = useState(template?.international ?? new Set(planned?.map((s) => s.country).filter(Boolean)).size > 1);
  const [laundry, setLaundry] = useState(template?.laundry ?? false);
  const [bags, setBags] = useState<BagType[]>(template?.bags ?? ["cabin"]);
  const [errors, setErrors] = useState<{ stops?: string; dates?: string }>({});

  const weather = useTripWeather(stops, startDate, endDate);
  const datesOk = isDay(startDate) && isDay(endDate) && endDate >= startDate;
  const people = travellers.map((t, i) => ({ ...t, name: t.name.trim() || (i === 0 ? "Me" : `Traveller ${i + 1}`) }));

  const input = {
    tripType, activities, international, laundry, travellers: people, weather: weather.data ?? null,
    startDate: datesOk ? startDate : today(),
    endDate: datesOk ? endDate : shiftDay(today(), (template?.days ?? 5) - 1),
  };
  const inputKey = JSON.stringify(input);
  const preview = useMemo(() => {
    const { items, skipped } = generatePackingList(JSON.parse(inputKey), history);
    const list = bags.map((type) => createBag(type));
    const placed = autoAssign({ bags: list, items });
    return { items, skipped, loads: list.map((bag) => bagLoad(bag, placed)) };
  }, [inputKey, history, bags]);
  const grams = preview.items.reduce((sum, i) => sum + itemWeight(i), 0);
  const highlights = preview.items.filter((i) => /°C|Rain|Snow|UV|forgot/.test(i.reason)).slice(0, 5);

  const addStop = (place: Place) => {
    setStops((s) => [...s, { id: newId(), name: place.name, country: place.country, lat: place.lat, lon: place.lon }]);
    setErrors((e) => ({ ...e, stops: undefined }));
  };

  const pickStart = (value: string) => {
    setStartDate(value);
    // Keep the end date sensible instead of making people fix it.
    if (isDay(value) && (!isDay(endDate) || endDate < value)) setEndDate(shiftDay(value, (template?.days ?? 5) - 1));
    setErrors((e) => ({ ...e, dates: undefined }));
  };

  const setBagCount = (type: BagType, count: number) =>
    setBags((current) => [...current.filter((b) => b !== type), ...Array<BagType>(Math.max(0, Math.min(4, count))).fill(type)]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const problems: typeof errors = {};
    if (stops.length === 0) problems.stops = "Search for a place and pick it from the list.";
    if (!isDay(startDate) || !isDay(endDate)) problems.dates = "Pick the day you leave and the day you come back.";
    else if (endDate < startDate) problems.dates = "The return date is before the departure date.";
    else if (tripLength(startDate, endDate) > MAX_LENGTH) problems.dates = `Trips can be up to ${MAX_LENGTH} days long.`;
    setErrors(problems);
    if (problems.stops || problems.dates) {
      document.getElementById(problems.stops ? "destination" : "start-date")?.focus();
      return;
    }
    const named = bags.map((type, i) => {
      const twins = bags.filter((b) => b === type).length;
      const number = bags.slice(0, i + 1).filter((b) => b === type).length;
      return createBag(type, twins > 1 ? `${BAG_TYPES[type].label} ${number}` : undefined);
    });
    const { trip, skipped } = createTrip({ ...input, stops, bags: named }, history);
    addTrip(trip);
    toast.success(`${trip.items.length} things to pack`, skipped.length ? { description: `Left out because you never used them: ${skipped.join(", ")}` } : undefined);
    navigate(`/trips/${trip.id}`);
  };

  return (
    <div className="container px-4 py-12">
      <PageHeader title={template ? template.title : "Plan a new trip"}>{template ? "The template is filled in. Add your place and dates." : "A few details, and your list is ready."}</PageHeader>
      <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Section title="Where to?">
            <div className="space-y-3">
              <Label htmlFor="destination" className="sr-only">Destination</Label>
              <PlaceSearch id="destination" onSelect={addStop} placeholder={stops.length ? "Add another stop" : "Search for a city"} />
              {errors.stops && <p role="alert" className="text-sm font-medium text-destructive">{errors.stops}</p>}
              <StopList stops={stops} onChange={setStops} />
            </div>
          </Section>

          <Section title="When?">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="start-date">Leaving</Label><Input id="start-date" type="date" value={startDate} min={today()} onChange={(e) => pickStart(e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="end-date">Back home</Label><Input id="end-date" type="date" value={endDate} min={startDate || today()} onChange={(e) => { setEndDate(e.target.value); setErrors((x) => ({ ...x, dates: undefined })); }} /></div>
            </div>
            {errors.dates && <p role="alert" className="mt-3 text-sm font-medium text-destructive">{errors.dates}</p>}
          </Section>

          <Section title="What kind of trip?">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Trip type">
              {TRIP_TYPES.map((t) => <Chip key={t.id} selected={tripType === t.id} onClick={() => setTripType(t.id)}><span aria-hidden>{t.emoji}</span> {t.label}</Chip>)}
            </div>
            <h3 className="mb-3 mt-6 font-semibold">What will you do there?</h3>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Activities">
              {ACTIVITIES.map(({ id, label, icon: Icon }) => (
                <Chip key={id} selected={activities.includes(id)} onClick={() => setActivities((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))}><Icon /> {label}</Chip>
              ))}
            </div>
            <div className="mt-7 space-y-5 border-t border-border pt-6">
              <Toggle id="international" label="Crossing a border" hint="Adds your passport, adapter and entry papers" checked={international} onChange={setInternational} />
              <Toggle id="laundry" label="I can wash clothes there" hint="Packs fewer outfits" checked={laundry} onChange={setLaundry} />
            </div>
          </Section>

          <Section title="Who is packing?">
            <ul className="space-y-2">
              {travellers.map((t, i) => (
                <li key={t.id} className="flex gap-2">
                  <Input aria-label={`Traveller ${i + 1}`} value={t.name} maxLength={60} placeholder={i === 0 ? "Me" : `Traveller ${i + 1}`} onChange={(e) => setTravellers((all) => all.map((x) => (x.id === t.id ? { ...x, name: e.target.value } : x)))} />
                  {travellers.length > 1 && <Button type="button" variant="ghost" size="icon" aria-label={`Remove traveller ${i + 1}`} onClick={() => setTravellers((all) => all.filter((x) => x.id !== t.id))}><X /></Button>}
                </li>
              ))}
            </ul>
            {travellers.length < MAX_TRAVELLERS && <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setTravellers((all) => [...all, { id: newId(), name: "" }])}><Plus /> Add someone</Button>}
          </Section>

          <Section title="Which bags?">
            <ul className="divide-y divide-border">
              {(Object.keys(BAG_TYPES) as BagType[]).map((type) => {
                const { label, hint, icon: Icon, limitKg } = BAG_TYPES[type];
                const count = bags.filter((b) => b === type).length;
                return (
                  <li key={type} className="flex items-center gap-4 py-3">
                    <Icon className="h-6 w-6 text-brand" />
                    <div className="flex-1"><p className="font-medium">{label}</p><p className="text-sm text-muted-foreground">{hint}, {limitKg} kg (you can change this later)</p></div>
                    <div className="flex items-center gap-1">
                      <Button type="button" variant="outline" size="icon" className="h-9 w-9" disabled={count === 0} aria-label={`Fewer: ${label}`} onClick={() => setBagCount(type, count - 1)}><Minus /></Button>
                      <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">{count}</span>
                      <Button type="button" variant="outline" size="icon" className="h-9 w-9" disabled={count === 4} aria-label={`More: ${label}`} onClick={() => setBagCount(type, count + 1)}><Plus /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-lg">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Sparkles className="h-5 w-5 text-brand" /> Your list so far</h2>
            <div className="mt-4 flex items-end gap-6">
              <div><CountUp value={preview.items.length} className="font-sans text-5xl font-bold" /><p className="text-sm text-muted-foreground">items</p></div>
              <div><CountUp value={grams} format={formatWeight} className="font-sans text-2xl font-bold" /><p className="text-sm text-muted-foreground">without the bags</p></div>
            </div>

            <div className="mt-5 min-h-12 border-t border-border pt-4 text-sm">
              {weather.isFetching ? (
                <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Checking the weather…</p>
              ) : weather.isError ? (
                <p className="text-muted-foreground">The weather service is not reachable. You can add the weather to your list later.</p>
              ) : weather.data ? (
                <p className="flex gap-2"><CloudSun className="h-5 w-5 shrink-0 text-brand" /><span><strong>{Math.round(weather.data.min)} to {Math.round(weather.data.max)}°C</strong>{weather.data.rainyDays > 0 && `, rain on ${weather.data.rainyDays} ${weather.data.rainyDays === 1 ? "day" : "days"}`}<span className="block text-muted-foreground">{weather.data.source === "forecast" ? "From the forecast" : "Based on the same dates last year"}</span></span></p>
              ) : (
                <p className="text-muted-foreground">Add a place and dates to include the weather.</p>
              )}
            </div>

            <ul className="mt-3 space-y-1.5">
              <AnimatePresence initial={false}>
                {highlights.map((item) => {
                  const Icon = categoryInfo(item.category).icon;
                  return (
                    <motion.li key={`${item.name}${item.travellerId}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-2 overflow-hidden text-sm">
                      <Icon className="h-4 w-4 shrink-0 text-brand" /><span className="font-medium">{item.name}</span><span className="ml-auto truncate text-muted-foreground">{item.reason}</span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            {datesOk && preview.loads.some((l) => l.over) && <p className="mt-4 rounded-lg bg-warning/10 p-3 text-sm font-medium text-warning">This will not fit your bag allowance. Add a bag, or turn on washing clothes.</p>}
            <Button type="submit" variant="hero" size="lg" className="mt-6 w-full">Create packing list <ArrowRight /></Button>
          </div>
        </aside>
      </form>
    </div>
  );
};

export default NewTrip;
