import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Plane } from "lucide-react";
import { useRef, useState, type ComponentType } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { DoorScene, HomeScene, PackScene, RouteScene, TasksScene, ThereScene, TogetherScene, WeighScene, type SceneProps } from "./scenes";

interface Chapter {
  when: string;
  short: string;
  title: string;
  text: string;
  more: string;
  sky: string;
  dark?: boolean;
  Scene: ComponentType<SceneProps>;
}

const CHAPTERS: Chapter[] = [
  { when: "Three weeks before", short: "3 weeks", title: "Work out the route", text: "Add stops by name, by landmark or by tapping the map. Then compare flying, train, bus and driving on time, price and CO₂.", more: "You see the weather for every stop, and one button turns the route into a packing list.", sky: "from-[#bcd9ee] to-[#f7efe2]", Scene: RouteScene },
  { when: "Two weeks before", short: "2 weeks", title: "Get the errands done", text: "To-dos count back from the day you leave, so “refill prescriptions” turns up while there is still time.", more: "Trips abroad add passport, visa and insurance. Send it all to your calendar, or add your own.", sky: "from-[#93cdf2] to-[#e9f6fd]", Scene: TasksScene },
  { when: "One week before", short: "1 week", title: "Bring everyone in", text: "Everybody gets their own list, and the sunscreen is only packed once. Type “Snorkel x2” and it is on there.", more: "Share the whole list with one link. It lives inside the link itself, so nobody needs an account.", sky: "from-[#8ed6c6] to-[#f0faf2]", Scene: TogetherScene },
  { when: "Two days before", short: "2 days", title: "Weigh it at home", text: "Every item has a weight. PackPal spreads them over your bags, warns you before the airline does, and says what to take out.", more: "Drag things between bags or tap “Arrange for me”. Things security would stop get flagged, with a fix.", sky: "from-[#f8c07a] to-[#fdf0dc]", Scene: WeighScene },
  { when: "The night before", short: "1 day", title: "Pack with me", text: "One thing at a time, in the order it goes in: shoes at the bottom, soft things in the middle, liquids on top.", more: "Tap or swipe. Anything that is not ready yet comes back at the end.", sky: "from-[#0b1626] to-[#2a4566]", dark: true, Scene: PackScene },
  { when: "The morning you leave", short: "Today", title: "Check the door, tag the bag", text: "Your toothbrush and charger cannot be packed the night before. They wait for you here, on the way out.", more: "Print a luggage tag for each bag. Whoever finds it scans the code and can call you.", sky: "from-[#f3a083] to-[#ffe9cd]", Scene: DoorScene },
  { when: "While you are there", short: "Day 3", title: "Dress for today", text: "Each day shows what to wear, picked from what you really brought. If the forecast turns, your list says so.", more: "It all opens without a connection, on the plane or on the mountain.", sky: "from-[#46b8e0] to-[#dcf6ef]", Scene: ThereScene },
  { when: "The last day", short: "Home", title: "Leave nothing behind", text: "Switch to coming home and tick it all off again before you hand in the key.", more: "Then say what you never used and what you missed. Your next list starts from that.", sky: "from-[#1f1a3d] via-[#6b2f58] to-[#d56a4c]", dark: true, Scene: HomeScene },
];
const N = CHAPTERS.length;

const Words = ({ chapter, className }: { chapter: Chapter; className?: string }) => (
  <div className={cn(chapter.dark ? "text-white" : "text-[#17222c]", className)}>
    <p className="text-base font-semibold sm:text-xl">{chapter.when}</p>
    <h3 className="mt-1 text-3xl font-extrabold leading-none sm:text-5xl xl:text-7xl">{chapter.title}</h3>
    <p className="mt-3 max-w-lg text-base leading-snug sm:mt-5 sm:text-xl sm:leading-relaxed">{chapter.text}</p>
    <p className="mt-4 hidden max-w-lg text-lg leading-relaxed md:block">{chapter.more}</p>
  </div>
);

const Hills = () => (
  <svg viewBox="0 0 1440 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[24%] w-full" aria-hidden>
    <path d="M0 120C180 40 320 60 480 110S820 190 1010 100s300-50 430 10v110H0Z" fill="#0f2430" opacity=".14" />
    <path d="M0 170c200-60 380-40 560-10s420 40 620-20 220-20 260-10v90H0Z" fill="#0f2430" opacity=".26" />
  </svg>
);

/** Middle of a chapter on the 0 to 1 scale. */
const mid = (i: number) => (i + 0.5) / N;

const Sky = ({ progress, index }: { progress: MotionValue<number>; index: number }) => {
  // The sun climbs and sets by the night before, comes up again on the morning you leave, and sets on the last day.
  const at = [0, mid(1), mid(2), mid(3), mid(4) - 0.03, mid(4), mid(5), mid(6), 1];
  const wide = useMediaQuery("(min-width: 768px)");
  const sunX = useTransform(progress, at, ["43vw", "46vw", "57vw", "80vw", "94vw", "42vw", "45vw", "50vw", "88vw"]);
  // On a phone the words fill the top, so sun and moon stay low over the hills.
  const sunY = useTransform(progress, at, wide ? ["52vh", "14vh", "9vh", "34vh", "104vh", "104vh", "42vh", "9vh", "74vh"] : ["84vh", "72vh", "69vh", "76vh", "104vh", "104vh", "74vh", "68vh", "76vh"]);
  const moonY = useTransform(progress, [mid(3), mid(4), mid(5)], ["110vh", wide ? "12vh" : "48vh", "110vh"]);
  const planeX = useTransform(progress, [mid(5) - 0.03, mid(6) - 0.02], ["44vw", "112vw"]);
  const planeOpacity = useTransform(progress, [mid(5) - 0.04, mid(5) - 0.02], [0, 1]);
  const planeY = useTransform(progress, [mid(5) - 0.03, mid(6) - 0.02], ["80vh", "10vh"]);
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden>
      {CHAPTERS.map((c, i) => <div key={c.when} className={cn("absolute inset-0 bg-gradient-to-b transition-opacity duration-1000", c.sky, i === index ? "opacity-100" : "opacity-0")} />)}
      <div className={cn("absolute inset-0 transition-opacity duration-1000 [background-image:radial-gradient(circle,rgba(255,255,255,.85)_1px,transparent_1.6px),radial-gradient(circle,rgba(255,255,255,.5)_1px,transparent_1.6px)] [background-position:0_0,43px_67px] [background-size:113px_131px,157px_97px]", index === 4 ? "opacity-70" : "opacity-0")} />
      <motion.span style={{ x: sunX, y: sunY }} className="absolute left-0 top-0 h-24 w-24 rounded-full bg-[#ffd34f] shadow-[0_0_90px_30px_rgba(255,211,79,.55)] sm:h-32 sm:w-32" />
      <motion.span style={{ y: moonY }} className="absolute top-0 left-[5%] h-14 w-14 md:left-[46%] md:h-20 md:w-20 rounded-full shadow-[inset_-18px_-6px_0_0_#f4f1de]" />
      <motion.span style={{ x: planeX, y: planeY, opacity: planeOpacity }} className="absolute left-0 top-0 text-white drop-shadow-lg"><span className="absolute right-10 top-1/2 h-1 w-64 origin-right rotate-[-14deg] bg-gradient-to-l from-white/80 to-transparent" /><Plane className="relative h-14 w-14 rotate-[31deg]" fill="currentColor" /></motion.span>
      <Hills />
    </div>
  );
};

const Stacked = () => (
  <>
    {CHAPTERS.map((chapter) => (
      <div key={chapter.when} className={cn("bg-gradient-to-b py-16", chapter.sky)}>
        <div className="container grid items-center gap-8 px-4 md:grid-cols-2">
          <Words chapter={chapter} />
          <div aria-hidden className={cn(chapter.dark && "text-white")}><chapter.Scene active /></div>
        </div>
      </div>
    ))}
  </>
);

const Pinned = () => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [index, setIndex] = useState(0);
  const [near, setNear] = useState(false);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setIndex(Math.min(N - 1, Math.max(0, Math.floor(p * N))));
    setNear(p > 0);
  });
  const goTo = (i: number) => {
    const el = ref.current!;
    const room = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + mid(i) * room, behavior: "smooth" });
  };

  return (
    <div ref={ref} style={{ height: `${N * 80 + 100}vh` }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <Sky progress={scrollYProgress} index={index} />
        <div className="container relative h-full px-4 pb-20 pt-10 sm:pt-16">
          {CHAPTERS.map((chapter, i) => {
            const on = i === index;
            return (
              <div key={chapter.when} className={cn("absolute inset-x-4 bottom-20 top-8 flex flex-col justify-start gap-5 transition-[opacity,visibility] md:grid md:grid-cols-2 md:items-center md:gap-10 lg:gap-20 xl:inset-x-8", on ? "visible opacity-100 delay-200 duration-500" : "invisible opacity-0 duration-200")}>
                <motion.div initial={false} animate={{ y: on ? 0 : i < index ? -70 : 70 }} transition={{ duration: 0.6, ease: [0.21, 0.6, 0.35, 1] }}><Words chapter={chapter} /></motion.div>
                <motion.div aria-hidden initial={false} animate={{ y: on ? 0 : i < index ? -160 : 160, rotate: on ? 0 : i < index ? -4 : 4 }} transition={{ type: "spring", stiffness: 120, damping: 20 }} className={cn("mx-auto w-full max-w-lg", chapter.dark && "text-white")}><chapter.Scene active={on && near} /></motion.div>
              </div>
            );
          })}
        </div>
        <nav aria-label="Moments of the trip" className="absolute inset-x-0 bottom-0 z-10 bg-[#0f1b26] text-white">
          <ol className="container flex px-2 sm:px-4">
            {CHAPTERS.map((c, i) => (
              <li key={c.when} className="flex-1">
                <button type="button" onClick={() => goTo(i)} aria-label={`${c.when}: ${c.title}`} aria-current={i === index ? "step" : undefined} className="group flex w-full flex-col items-center gap-1.5 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
                  <span className={cn("h-1.5 w-full rounded-full transition-colors duration-500", i <= index ? "bg-primary" : "bg-white/20 group-hover:bg-white/40")} />
                  <span className={cn("whitespace-nowrap text-[11px] sm:text-sm", i === index ? "font-bold" : "hidden text-white/75 sm:block")}>{c.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </div>
  );
};

/** One trip from the first idea to the way home, with every part of PackPal where you need it. */
const Journey = () => {
  const reduced = useReducedMotion();
  // Pinned on tall enough screens, plain stacked sections otherwise.
  const roomy = useMediaQuery("(min-height: 640px)");
  return (
    <section aria-labelledby="journey">
      <div className="container px-4 pb-16 pt-10"><h2 id="journey" className="max-w-4xl text-4xl font-bold sm:text-6xl">One trip, from the first idea to the unpacked bag</h2></div>
      {reduced || !roomy ? <Stacked /> : <Pinned />}
    </section>
  );
};

export default Journey;
