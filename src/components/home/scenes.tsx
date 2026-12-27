import { AnimatePresence, motion } from "framer-motion";
import { BatteryWarning, Bus, CalendarPlus, Car, Check, CloudRain, DoorOpen, Feather, Link2, Moon, Plane, Sparkles, TrainFront, WifiOff, type LucideIcon } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import LuggageTag from "@/components/LuggageTag";
import WeatherIcon from "@/components/WeatherIcon";
import { bagLoad, bagWarnings, formatWeight, lighterIdeas } from "@/lib/baggage";
import { wearOn } from "@/lib/outfits";
import { LAYERS, layerOf } from "@/lib/packOrder";
import { createItem, generatePackingList } from "@/lib/packingEngine";
import { defaultTasks } from "@/lib/timeline";
import { best, compareModes, formatHours, formatRupees, type Mode } from "@/lib/transport";
import type { Bag, TripItem, TripWeather, WeatherDay } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useSteps } from "./useSteps";

/**
 * Small working models of PackPal's screens. The numbers, warnings and order come from the
 * same functions the app uses; only the trip is made up.
 */
export interface SceneProps {
  active: boolean;
}

const Panel = ({ className, children }: { className?: string; children: ReactNode }) => (
  <div className={cn("rounded-2xl bg-card p-4 text-card-foreground shadow-2xl shadow-black/20 sm:p-5", className)}>{children}</div>
);

const Tick = ({ on }: { on: boolean }) => (
  <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition-colors duration-300", on ? "border-meter bg-meter text-card" : "border-muted-foreground/40")}>{on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
);

const pop = { initial: { opacity: 0, y: 24, scale: 0.95 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, scale: 0.95 }, transition: { type: "spring", stiffness: 300, damping: 26 } } as const;

// Mumbai to Goa to Hampi, with rounded distances.
const LEGS = [{ airKm: 415, road: { km: 590, hours: 11 } }, { airKm: 215, road: { km: 340, hours: 7.5 } }].map((leg) => ({ ...leg, road: { ...leg.road, path: [] } }));
const MODE_ICON: Record<Mode, [LucideIcon, string]> = { flight: [Plane, "Fly"], train: [TrainFront, "Train"], bus: [Bus, "Bus"], drive: [Car, "Drive"] };

export const RouteScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 4, 650);
  const modes = compareModes(LEGS);
  const greenest = best(modes, (m) => m.co2);
  const stops = [{ x: 40, y: 34, name: "Mumbai", temp: 30 }, { x: 92, y: 128, name: "Goa", temp: 31, up: 17 }, { x: 250, y: 92, name: "Hampi", temp: 29 }];
  return (
    <Panel className="overflow-hidden p-0 sm:p-0">
      <svg viewBox="0 0 340 165" className="w-full bg-[#dcebe4] dark:bg-[#24383f]" aria-hidden>
        <path d="M0 0H26C34 40 24 62 48 92C62 120 66 142 84 165H0Z" className="fill-[#a9d3e6] dark:fill-[#17303f]" />
        <motion.path d="M40 34C70 60 60 100 92 128C140 150 190 110 250 92" fill="none" className="stroke-brand" strokeWidth="3.5" strokeLinecap="round" initial={false} animate={{ pathLength: step >= 2 ? 1 : step === 1 ? 0.42 : 0 }} transition={{ duration: 0.7 }} />
        {stops.map((s, i) => (
          <motion.g key={s.name} initial={false} animate={{ opacity: step >= i ? 1 : 0, scale: step >= i ? 1 : 0.4 }} style={{ transformOrigin: `${s.x}px ${s.y}px` }}>
            <circle cx={s.x} cy={s.y} r="10" className="fill-brand" /><circle cx={s.x} cy={s.y} r="4" className="fill-card" />
            <text x={s.x + 17} y={s.y + 1 - (s.up ?? 0)} className="fill-foreground text-[13px] font-bold">{s.name}</text>
            <text x={s.x + 17} y={s.y + 16 - (s.up ?? 0)} className="fill-foreground text-[12px]">{s.temp}°C</text>
          </motion.g>
        ))}
      </svg>
      <ul className="grid gap-0.5 p-3 text-sm sm:p-4">
        {modes.map((m, i) => {
          const [Icon, label] = MODE_ICON[m.mode];
          return (
            <motion.li key={m.mode} initial={false} animate={{ opacity: step >= 3 ? 1 : 0, x: step >= 3 ? 0 : 24 }} transition={{ delay: i * 0.08 }} className={cn("grid grid-cols-[1.4rem_1fr_4.6rem_5.6rem] items-center gap-2 rounded-lg px-2 py-1.5 tabular-nums transition-colors sm:grid-cols-[1.4rem_1fr_5rem_5rem_5.8rem]", step >= 4 && m.mode === greenest && "bg-primary text-primary-foreground")}>
              <Icon className="h-4 w-4" /><span className="font-semibold">{label}</span><span>{formatHours(m.hours)}</span><span className="hidden sm:block">{formatRupees(m.cost[0])}+</span><span className="text-right">{Math.round(m.co2)} kg CO₂</span>
            </motion.li>
          );
        })}
      </ul>
    </Panel>
  );
};

const TASKS = defaultTasks({ international: true, activities: [] }).filter((t) => t.offsetDays >= -14);

export const TasksScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 4, 700);
  const list = TASKS.filter((t) => /insurance|bank|prescriptions|laundry|online/i.test(t.title));
  return (
    <div className="relative pb-10">
      <Panel>
        <ul className="space-y-3 sm:space-y-4">
          {list.map((t, i) => (
            <li key={t.title} className="flex items-center gap-3">
              <Tick on={step > i} />
              <span className={cn("flex-1 text-sm leading-snug transition-colors sm:text-base", step > i && "text-muted-foreground line-through")}>{t.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground sm:text-sm">{-t.offsetDays} {t.offsetDays === -1 ? "day" : "days"} before</span>
            </li>
          ))}
        </ul>
      </Panel>
      <AnimatePresence>{step >= 3 && <motion.div {...pop} className="absolute bottom-0 right-3 flex items-center gap-3 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-xl"><CalendarPlus className="h-5 w-5" /> Added to your calendar</motion.div>}</AnimatePresence>
    </div>
  );
};

export const TogetherScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 5, 750);
  const typed = "Snorkel x2";
  const people = ["Everyone", "Asha", "Ravi"];
  const rows = [["Swimwear", "Asha"], ["Swimwear", "Ravi"], ["Sunscreen", ""], ["Camera lenses", "Ravi"], ["Running shoes", "Ravi"], ["Book or e-reader", "Asha"]].filter(([, who]) => step < 4 || who === "Ravi");
  return (
    <div className="relative pb-10">
      <Panel>
        <div className="flex gap-2">
          {people.map((p, i) => <span key={p} className={cn("rounded-full border px-3 py-1 text-sm font-medium transition-colors", (step >= 4 ? i === 2 : i === 0) ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{p}</span>)}
        </div>
        <div className="mt-3 flex h-10 items-center rounded-lg border border-input px-3 text-sm">
          {step === 0 || step >= 3 ? <span className="text-muted-foreground">Add something</span> : <motion.span key="typed" initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 0.8, ease: "linear" }}>{typed}</motion.span>}
        </div>
        <ul className="mt-3 min-h-[13rem] space-y-1.5">
          <AnimatePresence initial={false} mode="popLayout">
            {step >= 3 && step < 4 && <motion.li key="snorkel" layout {...pop} className="flex items-center gap-3 rounded-lg bg-primary px-2 py-1.5 text-primary-foreground"><span className="h-5 w-5 rounded border-2 border-current opacity-50" /> Snorkel <strong>×2</strong></motion.li>}
            {rows.map(([name, who]) => <motion.li key={name + who} layout {...pop} className="flex items-center gap-3 px-2 py-1.5"><Tick on={false} /> {name}<span className="ml-auto text-sm text-muted-foreground">{who || "Shared"}</span></motion.li>)}
          </AnimatePresence>
        </ul>
      </Panel>
      <AnimatePresence>{step >= 5 && <motion.div {...pop} className="absolute bottom-0 right-3 flex items-center gap-3 rounded-xl bg-[#17222c] px-4 py-3 text-sm font-semibold text-white shadow-xl"><Link2 className="h-5 w-5" /> Link copied. Ravi needs no account.</motion.div>}</AnimatePresence>
    </div>
  );
};

const HOLD: Bag = { id: "hold", name: "Checked bag", type: "checked", limitKg: 15, emptyKg: 3.5 };
const CABIN: Bag = { id: "cabin", name: "Cabin bag", type: "cabin", limitKg: 7, emptyKg: 2.2 };
const thing = (id: string, name: string, grams: number, bagId: string, essential = true): TripItem => createItem({ id, name, category: "gear", weight: grams, bagId, essential });
const LOADED = [
  thing("clothes", "Clothes", 4200, "hold"), thing("wash", "Wash bag", 900, "hold"), thing("tripod", "Travel tripod", 1200, "hold"),
  thing("bank", "Power bank", 250, "hold"), thing("laptop", "Laptop", 1400, "cabin"), thing("camera", "Camera body", 1150, "cabin"),
  thing("boots", "Hiking boots", 1200, "cabin"), thing("other", "Everything else", 1100, "cabin"),
];

export const WeighScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 4, 1100);
  const items = LOADED.filter((i) => step < 4 || i.id !== "boots").map((i) => (i.id === "bank" && step >= 2 ? { ...i, bagId: "cabin" } : i));
  const [warning] = bagWarnings({ bags: [HOLD, CABIN], items: items.filter((i) => i.id === "bank") });
  const loads = [HOLD, CABIN].map((bag) => bagLoad(bag, items));
  const [idea] = lighterIdeas(items.filter((i) => i.bagId === "cabin"), 1);
  return (
    <div className="space-y-3">
      <Panel className="space-y-5">
        {loads.map(({ bag, grams, limitGrams, over, ratio }) => (
          <div key={bag.id}>
            <p className="mb-1.5 flex items-baseline justify-between"><span className="font-semibold">{bag.name}</span><span className={cn("text-sm tabular-nums", over ? "font-semibold text-destructive" : "text-muted-foreground")}>{over ? `${formatWeight(grams - limitGrams)} too heavy` : `${(grams / 1000).toFixed(1)} of ${bag.limitKg} kg`}</span></p>
            <div className={cn("h-3 overflow-hidden rounded-full", over ? "bg-destructive/15" : "bg-meter/15")}><motion.div className={cn("h-full rounded-full", over ? "bg-destructive" : "bg-meter")} initial={false} animate={{ width: `${step === 0 ? 0 : Math.min(100, ratio * 100)}%` }} transition={{ type: "spring", stiffness: 90, damping: 18 }} /></div>
          </div>
        ))}
      </Panel>
      <div className="min-h-24">
        <AnimatePresence mode="wait">
          {warning && step >= 1 ? (
            <motion.div key="bank" {...pop} className="flex items-center gap-3 rounded-2xl bg-card p-4 text-card-foreground shadow-2xl shadow-black/20">
              <BatteryWarning className="h-8 w-8 shrink-0 text-destructive" />
              <p className="flex-1 text-sm leading-snug"><strong className="block text-base">{warning.itemName} in the checked bag</strong><span className="line-clamp-2">{warning.message}</span></p>
              <motion.span animate={{ scale: [1, 1, 0.9, 1] }} transition={{ duration: 1, times: [0, 0.7, 0.85, 1] }} className="shrink-0 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Move it</motion.span>
            </motion.div>
          ) : step >= 3 ? (
            <motion.div key="idea" {...pop} className="flex items-center gap-3 rounded-2xl bg-card p-4 text-card-foreground shadow-2xl shadow-black/20">
              {step === 3 && idea ? <><Feather className="h-8 w-8 shrink-0 text-brand" /><p className="text-sm"><strong className="block text-base">{idea.name}: −{formatWeight(idea.savedGrams)}</strong>{idea.how}</p></> : <><Check className="h-8 w-8 shrink-0 text-brand" /><p className="font-semibold">Both bags are fine now</p></>}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};

const ORDERED = [createItem({ name: "Hiking boots", category: "gear", weight: 1200, reason: "Hiking" }), createItem({ name: "T-shirts & tops", category: "clothing", weight: 160, qty: 5, reason: "Enough for 6 days" }), createItem({ name: "Swimwear", category: "clothing", weight: 150, qty: 2, reason: "Beach & swimming" }), createItem({ name: "Rain jacket", category: "clothing", weight: 350, reason: "Rain on 2 days" })];

export const PackScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 4, 1000);
  const current = ORDERED[Math.min(step, ORDERED.length - 1)];
  const layer = LAYERS[layerOf(current)];
  return (
    <div className="mx-auto max-w-sm">
      <div className="relative h-52 sm:h-60">
        <AnimatePresence mode="popLayout">
          {step < ORDERED.length ? (
            <motion.div key={current.id} initial={{ opacity: 0, y: -50, rotate: -3 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: 150, scale: 0.45 }} transition={{ duration: 0.4 }} className="absolute inset-x-0 top-0">
              <Panel className="text-center">
                <p className="text-sm font-semibold text-brand">{layer.title}</p>
                <p className="mt-2 font-display text-2xl font-bold sm:text-3xl">{current.name}{current.qty > 1 && ` ×${current.qty}`}</p>
                <p className="mt-1 text-sm text-muted-foreground">{current.reason}</p>
                <div className="mt-4 flex gap-2 text-sm font-semibold"><span className="flex-1 rounded-lg border border-border py-2.5">Not yet</span><span className="flex flex-[2] items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-primary-foreground"><Check className="h-4 w-4" /> It is in</span></div>
              </Panel>
            </motion.div>
          ) : (
            <motion.p key="done" {...pop} className="absolute inset-x-0 top-16 text-center font-display text-3xl font-bold">Zip it up. Sleep well.</motion.p>
          )}
        </AnimatePresence>
      </div>
      {/* The bag fills from the bottom, one layer per thing. */}
      <div className="relative mx-auto h-28 w-60 rounded-b-3xl border-[7px] border-t-0 border-[#7b8c99] bg-black/25 sm:h-32">
        <div className="absolute inset-x-2 bottom-2 flex flex-col-reverse gap-1.5">
          {["bg-[#7a5a44]", "bg-[#f4b740]", "bg-[#1f8a9c]", "bg-[#e2513a]"].map((color, i) => <motion.span key={color} initial={false} animate={{ opacity: step > i ? 1 : 0, y: step > i ? 0 : -40 }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.15 }} className={cn("h-4 rounded-md shadow-inner sm:h-5", color)} />)}
        </div>
      </div>
    </div>
  );
};

const OWNER = { name: "Asha Rao", phone: "+91 00000 00000", email: "" };

export const DoorScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 5, 600);
  const last = ["Toothbrush", "Phone charger", "Photo ID", "House keys"];
  return (
    <div className="flex items-start justify-center gap-4">
      <Panel className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-lg font-bold"><DoorOpen className="h-5 w-5 shrink-0 text-brand" /> Before you lock the door</p>
        <ul className="mt-4 space-y-3">{last.map((name, i) => <li key={name} className="flex items-center gap-3"><Tick on={step > i} /><span className={cn("transition-colors", step > i && "text-muted-foreground line-through")}>{name}</span></li>)}</ul>
      </Panel>
      <motion.div initial={false} animate={{ rotate: step >= 1 ? [14, -9, 6, -3, 3] : 14, opacity: step >= 1 ? 1 : 0, y: step >= 1 ? 0 : -40 }} transition={{ duration: 1.6 }} className="hidden w-64 shrink-0 origin-top lg:block">
        <LuggageTag owner={OWNER} bag="Checked bag" to="Goa" className="w-full shadow-2xl [&_svg]:h-24 [&_svg]:w-24 [&_svg+div]:text-xs" />
      </motion.div>
    </div>
  );
};

const DAYS: WeatherDay[] = [
  { date: "2027-01-05", code: 0, min: 22, max: 31, rain: 0, rainChance: 0 },
  { date: "2027-01-06", code: 2, min: 22, max: 30, rain: 0, rainChance: 10 },
  { date: "2027-01-07", code: 63, min: 21, max: 27, rain: 14, rainChance: 85 },
];
const GOA: TripWeather = { source: "forecast", min: 21, max: 31, rainyDays: 1, snowyDays: 0, uvMax: 9, windMax: 18, fetchedAt: "", stops: [] };

export const ThereScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 3, 1300);
  const items = useMemo(() => generatePackingList({ tripType: "leisure", activities: ["beach"], startDate: "2027-01-05", endDate: "2027-01-10", international: false, laundry: false, travellers: [], weather: GOA }).items, []);
  const day = Math.min(step, 2);
  return (
    <div className="space-y-3">
      <Panel>
        <div className="grid grid-cols-3 gap-2">
          {DAYS.map((d, i) => <div key={d.date} className={cn("rounded-xl border-2 py-3 text-center transition-colors duration-500", i === day ? "border-meter bg-meter/10" : "border-transparent")}><p className="text-sm font-medium">{["Tue", "Wed", "Thu"][i]}</p><WeatherIcon code={d.code} className="mx-auto my-1.5 h-8 w-8" /><p className="font-bold">{d.max}°</p></div>)}
        </div>
        <p className="mt-4 text-sm font-semibold">Wear</p>
        <ul className="mt-2 flex min-h-[7.5rem] flex-wrap content-start gap-2 sm:min-h-[5.5rem]">
          <AnimatePresence initial={false} mode="popLayout">
            {wearOn(DAYS[day], items).map((name) => <motion.li key={name} layout {...pop} className="rounded-full bg-muted px-3 py-1.5 text-sm">{name}</motion.li>)}
          </AnimatePresence>
        </ul>
      </Panel>
      <div className="flex flex-wrap gap-3">
        <motion.div initial={false} animate={{ opacity: step >= 2 ? 1 : 0, y: step >= 2 ? 0 : 20 }} className="flex flex-1 items-center gap-3 rounded-2xl bg-card p-4 text-sm text-card-foreground shadow-xl"><Sparkles className="h-6 w-6 shrink-0 text-secondary" /><p><strong className="block">The forecast changed</strong>Add a compact umbrella?</p><CloudRain className="ml-auto h-6 w-6 text-sky-500" /></motion.div>
        <motion.div initial={false} animate={{ opacity: step >= 3 ? 1 : 0, y: step >= 3 ? 0 : 20 }} className="hidden items-center gap-2 rounded-2xl bg-[#17222c] px-4 text-sm font-semibold text-white shadow-xl sm:flex"><WifiOff className="h-5 w-5" /> No signal? No problem.</motion.div>
      </div>
    </div>
  );
};

export const HomeScene = ({ active }: SceneProps) => {
  const step = useSteps(active, 5, 850);
  const back = ["Phone charger, still in the wall", "Swimwear, on the balcony", "Passport, in the safe"];
  return (
    <div className="space-y-3">
      <Panel>
        <p className="text-lg font-bold">Coming home</p>
        <ul className="mt-3 space-y-3">{back.map((name, i) => <li key={name} className="flex items-center gap-3"><Tick on={step > i} /><span className={cn("transition-colors", step > i && "text-muted-foreground line-through")}>{name}</span></li>)}</ul>
      </Panel>
      <motion.div initial={false} animate={{ opacity: step >= 4 ? 1 : 0, y: step >= 4 ? 0 : 24 }}>
        <Panel>
          <p className="font-bold">What did you never use?</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {["Third sweater", "Hair straightener", "Sunscreen"].map((name, i) => <span key={name} className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors duration-300", i < 1 && step >= 5 ? "border-foreground bg-foreground text-background" : "border-border")}>{name}</span>)}
          </div>
          <p className={cn("mt-3 flex items-center gap-2 text-sm text-muted-foreground transition-opacity duration-500", step < 5 && "opacity-0")}><Moon className="h-4 w-4 text-brand" /> After two trips unused, it stays off your list.</p>
        </Panel>
      </motion.div>
    </div>
  );
};
