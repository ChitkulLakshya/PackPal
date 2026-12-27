import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CircleAlert, CircleCheck, CircleX, Search } from "lucide-react";
import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { CARRY_ON_ITEMS, searchCarryOn, type CarryOnItem, type Verdict } from "@/lib/carryOn";
import { cn } from "@/lib/utils";

const ON_BELT = ([["Laptop or tablet", "💻"], ["Power bank", "🔋"], ["Shampoo, gel or lotion", "🧴"], ["Pocket knife or multitool", "🔪"], ["Prescription medicine", "💊"], ["Peanut butter, jam or honey", "🍯"], ["Tennis racket or bat", "🎾"], ["Wine or spirits", "🍷"], ["Gas canister", "🔥"]] as const)
  .flatMap(([name, emoji]) => {
    const item = CARRY_ON_ITEMS.find((i) => i.name === name);
    return item ? [{ item, emoji }] : [];
  });
const TRAY = 230;

const LOOK: Record<Verdict, { icon: typeof CircleCheck; label: string; className: string }> = {
  yes: { icon: CircleCheck, label: "Yes", className: "text-[#80ff80]" },
  limited: { icon: CircleAlert, label: "With limits", className: "text-[#ffd34f]" },
  no: { icon: CircleX, label: "No", className: "text-[#ff9a8a]" },
};

const Answer = ({ where, verdict }: { where: string; verdict: Verdict }) => {
  const { icon: Icon, label, className } = LOOK[verdict];
  return <span className="flex items-center gap-2"><Icon className={cn("h-5 w-5 shrink-0", className)} /><span className="text-white/70">{where}</span><strong>{label}</strong></span>;
};
const Answers = ({ item }: { item: CarryOnItem }) => <><Answer where="Cabin" verdict={item.cabin} /><Answer where="Hold" verdict={item.checked} /></>;

const Tray = ({ emoji }: { emoji: string }) => (
  <div className="relative mx-auto flex h-32 w-44 items-end justify-center rounded-b-3xl rounded-t-lg border-4 border-t-[10px] border-[#8b9aa6] bg-[#66757f] pb-3 shadow-xl">
    <span className="text-6xl leading-none">{emoji}</span>
  </div>
);

const Belt = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const n = ON_BELT.length;
  // The left edge of the belt sits in the middle of the screen, and each tray passes that point in turn.
  const x = useTransform(scrollYProgress, [0, 1], [TRAY * 0.3, -(n + 0.05) * TRAY]);
  const texture = useTransform(x, (v) => `${v}px 0`);
  const [scanned, setScanned] = useState(0);
  const [inside, setInside] = useState(0);
  useMotionValueEvent(x, "change", (v) => {
    setScanned(ON_BELT.filter((_, i) => v + (i + 0.5) * TRAY < -TRAY * 0.42).length);
    setInside(Math.min(n - 1, Math.max(0, Math.floor(-v / TRAY))));
  });

  return (
    <div ref={ref} className="h-[320vh]">
      <div className="sticky top-0 flex h-svh min-h-[560px] flex-col justify-center overflow-hidden">
        <div className="container px-4">
          <h2 id="belt" className="max-w-3xl text-4xl font-bold sm:text-6xl">Can I bring it? Find out before security does</h2>
        </div>
        <div className="relative mt-10 h-[19rem] sm:mt-16" aria-hidden>
          <div className="absolute inset-x-0 top-36 h-9 bg-[#0a1119]"><motion.div style={{ backgroundPosition: texture }} className="h-full w-full [background-image:repeating-linear-gradient(90deg,transparent_0_44px,rgba(255,255,255,.09)_44px_46px)]" /></div>
          <motion.ul style={{ x }} className="absolute left-1/2 top-4 flex">
            {ON_BELT.map(({ item, emoji }, i) => (
              <li key={item.name} style={{ width: TRAY }} className="shrink-0">
                <Tray emoji={emoji} />
                <motion.div initial={false} animate={{ opacity: scanned > i ? 1 : 0, y: scanned > i ? 0 : -14 }} className="mx-auto mt-12 hidden w-48 space-y-1 text-sm md:block">
                  <p className="mb-2 text-base font-bold leading-tight">{item.name}</p>
                  <Answers item={item} />
                </motion.div>
              </li>
            ))}
          </motion.ul>
          {/* A phone has no room beside the scanner, so the answer for what is inside goes below it. */}
          <div className="absolute inset-x-0 top-52 text-center md:hidden">
            <p className="text-xl font-bold">{ON_BELT[inside].item.name}</p>
            <p className="mt-2 flex justify-center gap-6"><Answers item={ON_BELT[inside].item} /></p>
          </div>
          {/* The window turns whatever is behind it into an X-ray picture. */}
          <div className="absolute left-1/2 top-0 h-44 w-56 -translate-x-1/2 -translate-y-3 rounded-2xl border-[10px] border-[#3b4d5b] shadow-2xl backdrop-invert backdrop-hue-rotate-180 backdrop-saturate-200">
            <span className="absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-t-lg bg-[#3b4d5b] px-4 py-1 text-xs font-semibold"><span className="h-2 w-2 rounded-full bg-primary" /> X-ray</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const Lineup = () => (
  <div className="container px-4 pt-20">
    <h2 id="belt" className="max-w-3xl text-4xl font-bold sm:text-6xl">Can I bring it? Find out before security does</h2>
    <ul className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
      {ON_BELT.map(({ item, emoji }) => <li key={item.name} className="flex items-center gap-5"><span className="text-5xl" aria-hidden>{emoji}</span><div className="space-y-1 text-sm"><p className="text-base font-bold">{item.name}</p><Answers item={item} /></div></li>)}
    </ul>
  </div>
);

const TRY = ["Hair straightener", "Honey", "Drone", "Insulin", "Lighter"];

/** Real items go through a scanner as you scroll; the search below is the app's own. */
const SecurityBelt = () => {
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const found = query.trim() ? searchCarryOn(query).slice(0, 3) : [];
  return (
    <section aria-labelledby="belt" className="bg-[#16212b] text-white">
      {reduced ? <Lineup /> : <Belt />}
      <div className="container grid gap-8 px-4 pb-24 pt-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h3 className="text-3xl font-bold">Not on the belt? Look it up</h3>
          <div className="relative mt-5">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/70" />
            <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search for a thing to bring" placeholder="Umbrella, drone, honey…" className="h-14 border-white/25 bg-white/10 pl-12 text-lg text-white placeholder:text-white/60" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">{TRY.map((t) => <button key={t} type="button" onClick={() => setQuery(t)} className="rounded-full border border-white/25 px-4 py-2 text-sm hover:bg-white/10">{t}</button>)}</div>
        </div>
        <div aria-live="polite" className="min-h-44">
          {found.length ? (
            <ul className="space-y-6">
              {found.map((item) => (
                <motion.li key={item.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                  <p className="text-xl font-bold">{item.name}</p>
                  <p className="mt-1.5 flex flex-wrap gap-x-6 gap-y-1"><Answers item={item} /></p>
                  <p className="mt-1.5 text-white/75">{item.note}</p>
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="text-lg text-white/75">{query.trim() ? "We do not have that one. Ask your airline to be sure." : "Batteries, liquids, blades, baby food, sports gear: each answer says why, and what the limit is."}</p>
          )}
          <Link to="/carry-on" className="mt-6 inline-flex items-center gap-2 font-semibold text-primary underline-offset-4 hover:underline">See the full list <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
};

export default SecurityBelt;
