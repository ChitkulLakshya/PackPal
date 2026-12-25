import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, BatteryWarning, Check, CloudRain, Link2, Moon, Undo2, WifiOff } from "lucide-react";
import { useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-travel.jpg";
import PackingStory from "@/components/home/PackingStory";
import Reveal from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { countdownLabel, tripPhase } from "@/lib/dates";
import { tripTitle } from "@/lib/exporters";
import { TEMPLATES } from "@/lib/templates";
import { useTrips } from "@/lib/tripStore";
import { cn } from "@/lib/utils";

const Feature = ({ title, text, children, className, delay }: { title: string; text: string; children: ReactNode; className?: string; delay?: number }) => (
  <Reveal delay={delay} className={cn("group flex flex-col justify-between gap-8 overflow-hidden rounded-2xl border border-border bg-card p-6 transition-shadow duration-300 hover:shadow-xl sm:p-8", className)}>
    <div>
      <h3 className="text-2xl font-bold">{title}</h3>
      <p className="mt-2 max-w-md text-muted-foreground">{text}</p>
    </div>
    <div aria-hidden>{children}</div>
  </Reveal>
);

const BagRow = ({ label, kg, limit, over }: { label: string; kg: number; limit: number; over?: boolean }) => (
  <div>
    <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span><span className={over ? "font-semibold text-destructive" : "text-muted-foreground"}>{kg.toFixed(1)} / {limit} kg</span></div>
    <div className={cn("h-2.5 overflow-hidden rounded-full", over ? "bg-destructive/15" : "bg-meter/15")}>
      <motion.div className={cn("h-full rounded-full", over ? "bg-destructive" : "bg-meter")} initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, (kg / limit) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.3, ease: "easeOut" }} />
    </div>
  </div>
);

const NextTrip = () => {
  const trips = useTrips();
  const next = trips.filter((t) => tripPhase(t) !== "past").sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  if (!next) return null;
  const packed = next.items.filter((i) => i.packed).length;
  return (
    <Link to={`/trips/${next.id}`} className="mt-8 flex max-w-md items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{tripTitle(next)}</p>
        <p className="text-sm text-muted-foreground">{countdownLabel(next)}, {packed} of {next.items.length} packed</p>
      </div>
      <span className="flex items-center gap-1 text-sm font-medium text-brand">Continue <ArrowRight className="h-4 w-4" /></span>
    </Link>
  );
};

const Index = () => {
  const hero = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: hero, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, 90]);
  const imageScale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [1, 1.12]);
  const textY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [0, -50]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.8], reduced ? [1, 1] : [1, 0]);

  return (
    <>
      <section ref={hero} className="relative overflow-hidden">
        <div className="container grid items-center gap-10 px-4 py-12 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2 lg:gap-14">
          <motion.div style={{ y: textY, opacity: textOpacity }}>
            <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="text-5xl font-extrabold leading-[1.02] sm:text-6xl xl:text-7xl">
              Never forget your{" "}
              <span className="bg-gradient-to-r from-meter to-secondary bg-clip-text text-transparent">essentials</span> again
            </motion.h1>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.12 }}>
              <p className="mt-6 max-w-lg text-xl leading-relaxed text-muted-foreground">
                Tell PackPal where and when. You get a list built from the real forecast, split over your bags and checked against airline rules.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="hero" size="lg" className="h-12 text-base"><Link to="/new-trip">Make a packing list <ArrowRight /></Link></Button>
                <Button asChild variant="outline" size="lg" className="h-12 text-base"><Link to="/trip-planner">Plan a route</Link></Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Free, and no account needed.</p>
              <NextTrip />
            </motion.div>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }} className="overflow-hidden rounded-3xl shadow-2xl">
            <motion.img style={{ y: imageY, scale: imageScale }} src={heroImage} alt="An open suitcase with neatly rolled clothes next to a passport and sunglasses" width={1920} height={1080} className="aspect-[4/3] w-full origin-top object-cover object-right lg:aspect-square" />
          </motion.div>
        </div>
      </section>

      <PackingStory />

      <section className="container px-4 py-24">
        <Reveal><h2 className="max-w-2xl text-4xl font-bold sm:text-5xl">The parts other packing lists leave to you</h2></Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-6">
          <Feature className="md:col-span-3" title="Know the weight before the airport does" text="Items carry an estimated weight. PackPal shares them out over your bags and shows which one is too heavy, and what to take out.">
            <div className="space-y-4">
              <BagRow label="Checked bag" kg={17.4} limit={23} />
              <BagRow label="Cabin bag" kg={7.6} limit={7} over />
            </div>
          </Feature>
          <Feature className="md:col-span-3" delay={0.08} title="Stops the wrong thing in the wrong bag" text="A power bank in the hold or a knife in your cabin bag gets flagged while you are still at home.">
            <div className="flex items-center gap-4 rounded-xl border border-destructive/40 bg-destructive/5 p-4">
              <BatteryWarning className="h-9 w-9 shrink-0 text-destructive" />
              <p className="text-sm"><strong className="block text-base">Power bank is in your checked bag</strong>Lithium batteries must stay in the cabin.</p>
              <span className="ml-auto hidden shrink-0 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground sm:block">Move it</span>
            </div>
          </Feature>
          <Feature className="md:col-span-2" title="Learns what you never use" text="Say what stayed in the suitcase, and it is left off the next list.">
            <p className="flex items-center gap-3 text-muted-foreground"><Moon className="h-6 w-6 text-brand" /><span className="line-through">Third sweater</span></p>
          </Feature>
          <Feature className="md:col-span-2" delay={0.08} title="Packs you home again" text="Switch to return mode and tick everything off before you leave the hotel.">
            <p className="flex items-center gap-3"><Undo2 className="h-6 w-6 text-brand transition-transform duration-500 group-hover:-rotate-45" /> Phone charger, still in the wall</p>
          </Feature>
          <Feature className="md:col-span-2" delay={0.16} title="Share with one link" text="The list lives inside the link itself. Your friends need no account.">
            <p className="flex items-center gap-3 truncate font-mono text-sm"><Link2 className="h-6 w-6 shrink-0 text-brand" /> /shared#1.q1YqS8…</p>
          </Feature>
        </div>
        <Reveal className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-muted-foreground">
          {[[CloudRain, "Real forecasts for every stop"], [WifiOff, "Works offline"], [Check, "Calendar, CSV and print"]].map(([Icon, label]) => {
            const I = Icon as typeof Check;
            return <span key={label as string} className="flex items-center gap-2"><I className="h-5 w-5 text-brand" /> {label as string}</span>;
          })}
        </Reveal>
      </section>

      <section className="overflow-hidden border-y border-border bg-muted/40 py-20">
        <Reveal className="container mb-10 flex flex-wrap items-end justify-between gap-4 px-4">
          <h2 className="text-4xl font-bold">Start from a trip like yours</h2>
          <Button asChild variant="link" className="px-0 text-base"><Link to="/templates">See all templates <ArrowRight /></Link></Button>
        </Reveal>
        <div className="flex w-max animate-marquee gap-5 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:overflow-x-auto">
          {[...TEMPLATES, ...TEMPLATES].map((t, i) => (
            <Link key={i} to={`/new-trip?template=${t.id}`} aria-hidden={i >= TEMPLATES.length} tabIndex={i >= TEMPLATES.length ? -1 : 0} className="w-64 shrink-0 rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-lg">
              <span className="text-4xl" aria-hidden>{t.emoji}</span>
              <h3 className="mt-4 text-lg font-bold">{t.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="container px-4 py-28 text-center">
        <Reveal from="scale">
          <h2 className="mx-auto max-w-3xl text-4xl font-bold sm:text-6xl">Where are you going next?</h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">Your list is ready about a minute after you decide.</p>
          <Button asChild variant="hero" size="lg" className="mt-8 h-12 text-base"><Link to="/new-trip">Make a packing list <ArrowRight /></Link></Button>
        </Reveal>
      </section>
    </>
  );
};

export default Index;
