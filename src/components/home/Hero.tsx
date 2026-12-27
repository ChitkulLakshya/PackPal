import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-travel.jpg";
import { Button } from "@/components/ui/button";
import { countdownLabel, tripPhase } from "@/lib/dates";
import { tripTitle } from "@/lib/exporters";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useTrips } from "@/lib/tripStore";
import { cn } from "@/lib/utils";

const NextTrip = () => {
  const trips = useTrips();
  const next = trips.filter((t) => tripPhase(t) !== "past").sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
  if (!next) return null;
  const packed = next.items.filter((i) => i.packed).length;
  return (
    <Link to={`/trips/${next.id}`} className="mt-7 flex max-w-md items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{tripTitle(next)}</p>
        <p className="text-sm text-muted-foreground">{countdownLabel(next)}, {packed} of {next.items.length} packed</p>
      </div>
      <span className="flex items-center gap-1 text-sm font-medium text-brand">Continue <ArrowRight className="h-4 w-4" /></span>
    </Link>
  );
};

/** Pinned to the real things in the photo, in percent of the photo. */
const PINS = [
  { name: "Sunglasses", why: "UV index up to 9", left: 51.5, top: 22, className: "hidden xl:flex" },
  { name: "T-shirts ×5", why: "Enough for 6 days", left: 68.5, top: 25, className: "flex" },
  { name: "Passport", why: "This trip crosses a border", left: 49, top: 52, className: "hidden xl:flex" },
  { name: "Swimwear", why: "You picked beach", left: 69.5, top: 78, className: "hidden sm:flex" },
  { name: "Rain jacket", why: "Rain on 2 days", left: 90, top: 66, flip: true, className: "flex" },
];

const Hero = () => {
  const ref = useRef<HTMLElement>(null);
  const wide = useMediaQuery("(min-width: 1024px)");
  const reduced = useReducedMotion() || !wide;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // Scrolling moves in on the suitcase until it fills the screen, which leads into the next section.
  const scale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [1, 2.1]);
  const textY = useTransform(scrollYProgress, [0, 0.6], reduced ? [0, 0] : [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0.1, 0.55], reduced ? [1, 1] : [1, 0]);
  const pinOpacity = useTransform(scrollYProgress, [0, 0.25], reduced ? [1, 1] : [1, 0]);
  const shadeOpacity = useTransform(scrollYProgress, [0.15, 0.6], reduced ? [1, 1] : [1, 0]);
  const opacity = useTransform(scrollYProgress, [0.6, 0.98], reduced ? [1, 1] : [1, 0]);
  // The next section waits underneath, so the faded picture must not catch its clicks.
  const visibility = useTransform(opacity, (v) => (v === 0 ? "hidden" : "visible"));

  return (
    <section ref={ref} className={cn("relative z-10 -mt-16", !reduced && "lg:pointer-events-none lg:h-[175vh]")}>
      <motion.div style={wide ? { opacity, visibility } : undefined} className="pointer-events-auto relative overflow-hidden bg-background pt-16 lg:sticky lg:top-0 lg:flex lg:h-screen lg:min-h-[620px] lg:items-center">
        <motion.div style={{ y: textY, opacity: textOpacity }} className="container relative z-10 px-4 pb-10 pt-12 lg:py-10">
          <div className="lg:max-w-[33rem] xl:max-w-[36rem]">
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.21, 0.6, 0.35, 1] }} className="text-5xl font-extrabold leading-[0.98] sm:text-7xl xl:text-[5.2rem]">
              Never forget your <span className="bg-gradient-to-r from-meter to-secondary bg-clip-text text-transparent">essentials</span> again
            </motion.h1>
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground sm:text-xl">
                Tell PackPal where and when. You get a list built from the real forecast, split over your bags and checked against airline rules.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild variant="hero" size="lg" className="h-12 text-base"><Link to="/new-trip">Make a packing list <ArrowRight /></Link></Button>
                <Button asChild variant="outline" size="lg" className="h-12 text-base"><Link to="/trip-planner">Plan a route</Link></Button>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Free, and no account needed.</p>
              <NextTrip />
            </motion.div>
          </div>
        </motion.div>

        <div className="relative h-[21rem] overflow-hidden [container-type:size] sm:h-[28rem] lg:absolute lg:inset-0 lg:h-auto">
          <motion.div style={{ scale }} className="absolute right-0 top-1/2 aspect-video w-[max(100cqw,177.8cqh)] origin-[74%_50%]">
            {/* Keeps the vertical centring out of the way of the scroll transform. */}
            <div className="absolute inset-0 -translate-y-1/2">
              <motion.img initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.1, ease: "easeOut" }} src={heroImage} alt="An open suitcase with neatly rolled clothes next to a passport and sunglasses" width={1920} height={1080} className="h-full w-full object-cover dark:brightness-[0.72]" />
              <motion.div style={{ opacity: pinOpacity }} aria-hidden>
                {PINS.map((pin, i) => (
                  <motion.div key={pin.name} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.8 + i * 0.18 }} style={{ [pin.flip ? "right" : "left"]: `${pin.flip ? 100 - pin.left : pin.left}%`, top: `${pin.top}%` }} className={cn("absolute items-start gap-2", pin.flip ? "origin-top-right flex-row-reverse" : "origin-top-left", pin.className)}>
                    <span className="relative -mx-2 -mt-2 h-4 w-4 shrink-0 rounded-full border-[3px] border-white bg-[#1f8a5b] shadow-md" />
                    <span className="mx-2 whitespace-nowrap rounded-xl bg-white/95 px-3 py-2 text-sm leading-tight text-[#1d2a35] shadow-lg"><strong className="block">{pin.name}</strong>{pin.why}</span>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </motion.div>
          <motion.div style={{ opacity: shadeOpacity }} className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background to-transparent to-20% lg:bg-gradient-to-r lg:from-background lg:via-background/80 lg:via-30% lg:to-transparent lg:to-[52%]" />
        </div>
      </motion.div>
    </section>
  );
};

export default Hero;
