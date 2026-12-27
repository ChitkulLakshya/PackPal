import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CloudRain, Minus, Mountain, Plus, Snowflake, Sun } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { formatWeight } from "@/lib/baggage";
import { ACTIVITIES, BAG_TYPES } from "@/lib/constants";
import { shiftDay } from "@/lib/dates";
import { generatePackingList } from "@/lib/packingEngine";
import type { ActivityId, TripWeather } from "@/lib/types";
import { cn } from "@/lib/utils";

const CLIMATES = [
  { id: "sun", label: "Hot", icon: Sun, min: 23, max: 31, rainyDays: 0, snowyDays: 0, uvMax: 9 },
  { id: "rain", label: "Rainy", icon: CloudRain, min: 11, max: 17, rainyDays: 3, snowyDays: 0, uvMax: 2 },
  { id: "chill", label: "Chilly", icon: Mountain, min: 4, max: 13, rainyDays: 1, snowyDays: 0, uvMax: 5 },
  { id: "snow", label: "Snowy", icon: Snowflake, min: -8, max: 1, rainyDays: 0, snowyDays: 3, uvMax: 2 },
];
const CHOICES: ActivityId[] = ["beach", "hiking", "snow", "photography", "work", "baby"];

interface Plan {
  climate: string;
  days: number;
  activities: ActivityId[];
  laundry: boolean;
  people: number;
}
interface Line {
  name: string;
  qty: number;
  grams: number;
  reason: string;
}

/** The same function that writes the list for a real trip. */
function listFor(plan: Plan): Line[] {
  const { min, max, rainyDays, snowyDays, uvMax } = CLIMATES.find((c) => c.id === plan.climate)!;
  const weather: TripWeather = { source: "forecast", min, max, rainyDays: Math.min(plan.days, rainyDays), snowyDays: Math.min(plan.days, snowyDays), uvMax, windMax: 10, fetchedAt: "", stops: [] };
  const start = "2027-01-04";
  const { items } = generatePackingList({
    tripType: "leisure", activities: plan.activities, laundry: plan.laundry, international: false, weather,
    startDate: start, endDate: shiftDay(start, plan.days - 1),
    travellers: Array.from({ length: plan.people }, (_, i) => ({ id: String(i), name: String(i) })),
  });
  const lines = new Map<string, Line>();
  for (const item of items) {
    const line = lines.get(item.name) ?? { name: item.name, qty: 0, grams: 0, reason: item.reason };
    line.qty += item.qty;
    line.grams += item.qty * item.weight;
    lines.set(item.name, line);
  }
  return [...lines.values()];
}

const START: Plan = { climate: "sun", days: 5, activities: ["beach"], laundry: false, people: 1 };

const names = (list: string[]) => (list.length > 3 ? `${list.slice(0, 3).join(", ")} and ${list.length - 3} more` : list.join(", "));

/** Change the trip and watch the list change with it. */
const ListLab = () => {
  const [plan, setPlan] = useState(START);
  const [lines, setLines] = useState(() => listFor(START));
  const [change, setChange] = useState<{ added: string[]; removed: string[]; resized: string[] }>({ added: [], removed: [], resized: [] });
  const [picked, setPicked] = useState("Sunscreen");

  const update = (patch: Partial<Plan>) => {
    const nextPlan = { ...plan, ...patch };
    const next = listFor(nextPlan);
    const before = new Map(lines.map((l) => [l.name, l.qty]));
    const after = new Set(next.map((l) => l.name));
    const added = next.filter((l) => !before.has(l.name)).map((l) => l.name);
    setPlan(nextPlan);
    setLines(next);
    setChange({ added, removed: lines.filter((l) => !after.has(l.name)).map((l) => l.name), resized: next.filter((l) => before.has(l.name) && before.get(l.name) !== l.qty).map((l) => `${l.name} ×${l.qty}`) });
    const explained = next.find((l) => added.includes(l.name) && l.reason) ?? (after.has(picked) ? null : next.find((l) => l.reason));
    if (explained) setPicked(explained.name);
  };

  const grams = lines.reduce((sum, l) => sum + l.grams, 0) / plan.people;
  const cabin = BAG_TYPES.cabin;
  const fits = grams + cabin.emptyKg * 1000 <= cabin.limitKg * 1000;
  const reason = lines.find((l) => l.name === picked);
  const news = [change.added.length && `Added ${names(change.added)}.`, change.removed.length && `Took out ${names(change.removed)}.`, change.resized.length && `Now ${names(change.resized)}.`].filter(Boolean).join(" ");

  return (
    <section aria-labelledby="lab" className="container px-4 py-24 lg:py-32">
      <Reveal className="max-w-3xl">
        <h2 id="lab" className="text-4xl font-bold sm:text-6xl">Change the trip, and the list changes with it</h2>
        <p className="mt-4 text-lg text-muted-foreground">Go on, try it. This is the real thing, not a picture of it.</p>
      </Reveal>

      <div className="mt-12 grid gap-10 lg:grid-cols-[20rem_1fr] lg:gap-16">
        <div className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <fieldset>
            <legend className="mb-3 font-semibold">Weather</legend>
            <div className="grid grid-cols-4 gap-2">
              {CLIMATES.map(({ id, label, icon: Icon, min, max }) => (
                <button key={id} type="button" aria-pressed={plan.climate === id} aria-label={`${label}, ${min} to ${max} degrees`} onClick={() => update({ climate: id })} className="relative flex flex-col items-center gap-1 rounded-xl border border-border py-3 text-sm font-medium">
                  {plan.climate === id && <motion.span layoutId="lab-climate" className="absolute -inset-px rounded-xl bg-primary" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <Icon className={cn("relative h-6 w-6", plan.climate === id && "text-primary-foreground")} />
                  <span className={cn("relative", plan.climate === id && "text-primary-foreground")}>{label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <p className="mb-3 flex justify-between font-semibold"><span id="lab-days">Days away</span><span className="tabular-nums">{plan.days}</span></p>
            <Slider aria-labelledby="lab-days" value={[plan.days]} min={1} max={14} step={1} onValueChange={([days]) => days !== plan.days && update({ days })} />
          </div>
          <fieldset>
            <legend className="mb-3 font-semibold">What will you do?</legend>
            <div className="flex flex-wrap gap-2">
              {CHOICES.map((id) => {
                const { label, icon: Icon } = ACTIVITIES.find((a) => a.id === id)!;
                const on = plan.activities.includes(id);
                return <button key={id} type="button" aria-pressed={on} onClick={() => update({ activities: on ? plan.activities.filter((a) => a !== id) : [...plan.activities, id] })} className={cn("flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}><Icon className="h-4 w-4" /> {label}</button>;
              })}
            </div>
          </fieldset>
          <div className="flex items-center justify-between"><Label htmlFor="lab-laundry" className="text-base font-semibold">Wash clothes on the way</Label><Switch id="lab-laundry" checked={plan.laundry} onCheckedChange={(laundry) => update({ laundry })} /></div>
          <div className="flex items-center justify-between">
            <span className="font-semibold">Travellers</span>
            <span className="flex items-center gap-3">
              <Button variant="outline" size="icon" aria-label="One traveller fewer" disabled={plan.people === 1} onClick={() => update({ people: plan.people - 1 })}><Minus /></Button>
              <span className="w-4 text-center text-lg font-bold tabular-nums" aria-live="polite">{plan.people}</span>
              <Button variant="outline" size="icon" aria-label="One more traveller" disabled={plan.people === 5} onClick={() => update({ people: plan.people + 1 })}><Plus /></Button>
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-border pb-5">
            <p className="font-display text-5xl font-extrabold tracking-tight tabular-nums">{lines.length} <span className="text-2xl font-bold">things</span></p>
            <p className="sm:text-right"><span className="block text-xl font-bold">{formatWeight(grams)}{plan.people > 1 && " each"}</span><span className={fits ? "text-brand" : "text-warning"}>{fits ? "Fits in a cabin bag" : "Too heavy for one cabin bag"}</span></p>
          </div>
          <p className="min-h-[4.5rem] py-4 text-muted-foreground sm:min-h-14" aria-live="polite">{news || "Tap anything on the list to see why it is there."}</p>
          <ul className="flex flex-wrap gap-2">
            <AnimatePresence initial={false} mode="popLayout">
              {lines.map((line) => {
                const fresh = change.added.includes(line.name);
                return (
                  <motion.li key={line.name} layout initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} transition={{ type: "spring", stiffness: 380, damping: 32 }}>
                    <button type="button" aria-pressed={picked === line.name} onClick={() => setPicked(line.name)} className={cn("rounded-full border px-4 py-2 text-sm transition-colors duration-500 sm:text-base", fresh ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-foreground/30", picked === line.name && "ring-2 ring-ring ring-offset-2 ring-offset-background")}>
                      {line.name}{line.qty > 1 && <span className="ml-1.5 font-bold tabular-nums">×{line.qty}</span>}
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-muted p-5 sm:p-6">
            <p className="min-w-52 flex-1"><strong className="block text-lg">{reason?.name}</strong><span className="text-muted-foreground">{reason?.reason || "Something everyone needs, on any trip"}</span></p>
            <Button asChild size="lg"><Link to="/new-trip">Do this for my trip <ArrowRight /></Link></Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ListLab;
