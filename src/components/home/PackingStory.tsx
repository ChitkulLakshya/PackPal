import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { Check, Scale } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface Piece {
  name: string;
  why: string;
  grams: number;
  className: string;
  /** Where it lands inside the suitcase, in percent. */
  box: { left: number; top: number; width: number; height: number };
  /** Where it waits before it is packed, in px from its landing spot. */
  start: { x: number; y: number; rotate: number };
}

const GINGHAM = "[background-image:repeating-linear-gradient(0deg,rgba(255,255,255,.35)_0_6px,transparent_6px_12px),repeating-linear-gradient(90deg,rgba(255,255,255,.35)_0_6px,transparent_6px_12px)]";

const PIECES: Piece[] = [
  { name: "T-shirts ×5", why: "Enough for 6 days", grams: 800, className: "bg-[#f4b740]", box: { left: 5, top: 6, width: 41, height: 20 }, start: { x: -170, y: -120, rotate: -24 } },
  { name: "Linen shirt", why: "Highs of 31°C", grams: 220, className: "bg-[#f2a08c]", box: { left: 5, top: 29, width: 41, height: 14 }, start: { x: -230, y: 30, rotate: 18 } },
  { name: "Shorts ×2", why: "Highs of 31°C", grams: 440, className: `bg-[#5f86a8] ${GINGHAM}`, box: { left: 5, top: 46, width: 41, height: 20 }, start: { x: -160, y: 170, rotate: -14 } },
  { name: "Swimwear", why: "You picked beach", grams: 300, className: "bg-[#1f8a9c]", box: { left: 5, top: 69, width: 41, height: 24 }, start: { x: -60, y: 260, rotate: 26 } },
  { name: "Rain jacket", why: "Rain on 2 days", grams: 350, className: "bg-[#e2513a]", box: { left: 54, top: 6, width: 41, height: 30 }, start: { x: 190, y: -140, rotate: 20 } },
  { name: "Wash bag", why: "Bottles under 100 ml", grams: 480, className: "bg-[#8fd0b4]", box: { left: 54, top: 39, width: 24, height: 26 }, start: { x: 240, y: 20, rotate: -22 } },
  { name: "Sunscreen", why: "UV index up to 9", grams: 100, className: "bg-[#fff1c9]", box: { left: 81, top: 39, width: 14, height: 26 }, start: { x: 220, y: 150, rotate: 32 } },
  { name: "Ear plugs", why: "You forgot these last time", grams: 20, className: "bg-[#c9b6e4]", box: { left: 54, top: 68, width: 41, height: 25 }, start: { x: 120, y: 250, rotate: -18 } },
];

const FIRST = 0.08;
const STEP = 0.098;
const at = (i: number) => FIRST + i * STEP;

const Cloth = ({ piece, index, progress }: { piece: Piece; index: number; progress: MotionValue<number> }) => {
  const range = [at(index), at(index) + STEP * 0.9];
  const x = useTransform(progress, range, [piece.start.x, 0]);
  const y = useTransform(progress, range, [piece.start.y, 0]);
  const rotate = useTransform(progress, range, [piece.start.rotate, 0]);
  const scale = useTransform(progress, range, [0.82, 1]);
  const opacity = useTransform(progress, [range[0] - 0.05, range[0] + 0.03], [0, 1]);
  const { left, top, width, height } = piece.box;
  return (
    <motion.div
      style={{ x, y, rotate, scale, opacity, left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
      className={cn("absolute rounded-[10px] shadow-[inset_0_-10px_14px_rgba(0,0,0,0.14),inset_0_4px_6px_rgba(255,255,255,0.3),0_6px_14px_rgba(0,0,0,0.22)]", piece.className)}
    />
  );
};

/** Scrolling packs a suitcase one item at a time, with the reason each one is there. */
const PackingStory = () => {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [packed, setPacked] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (value) => {
    setPacked(PIECES.filter((_, i) => value >= at(i) + STEP * 0.8).length);
  });

  const count = reduced ? PIECES.length : packed;
  const grams = 2200 + PIECES.slice(0, count).reduce((sum, p) => sum + p.grams, 0);

  return (
    <section ref={ref} aria-label="How a list comes together" className={cn("relative bg-muted/40", !reduced && "h-[320vh] lg:-mt-[100vh]")}>
      <div className={cn("flex items-center overflow-hidden", reduced ? "py-20" : "sticky top-0 h-screen")}>
        <div className="container grid items-center gap-8 px-4 md:grid-cols-2 lg:gap-16">
          <div className="order-2 md:order-1">
            <h2 className="text-3xl font-bold sm:text-4xl lg:text-5xl">Six days in Goa, packed as you scroll</h2>
            <p className="mt-3 hidden text-lg text-muted-foreground sm:block">Every suggestion tells you why it is on the list.</p>
            <ul className="mt-5 space-y-1.5 md:mt-8">
              {PIECES.map((piece, i) => {
                const done = i < count;
                return (
                  <li key={piece.name} className={cn("flex items-center gap-3 rounded-lg px-3 py-1.5 transition-colors duration-300 md:py-2", done ? "bg-card shadow-sm" : "opacity-45", !done && i > count && "hidden md:flex", done && i < count - 2 && "hidden md:flex")}>
                    <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded border-2 transition-colors duration-300", done ? "border-meter bg-meter text-card" : "border-muted-foreground/40")}>
                      {done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </span>
                    <span className="font-medium">{piece.name}</span>
                    <span className="ml-auto text-right text-sm text-muted-foreground">{piece.why}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="order-1 mx-auto w-full max-w-[260px] md:order-2 md:max-w-md">
            <div className="relative aspect-[5/4] rounded-[22px] border-[10px] border-[#26343d] bg-[#d9d4c8] shadow-2xl" aria-hidden>
              <div className="absolute -top-7 left-1/2 h-6 w-24 -translate-x-1/2 rounded-t-xl border-[6px] border-b-0 border-[#26343d]" />
              <div className="absolute inset-y-0 left-1/2 w-2.5 -translate-x-1/2 bg-[#26343d]" />
              {PIECES.map((piece, i) =>
                reduced ? (
                  <div key={piece.name} className={cn("absolute rounded-[10px] shadow-md", piece.className)} style={{ left: `${piece.box.left}%`, top: `${piece.box.top}%`, width: `${piece.box.width}%`, height: `${piece.box.height}%` }} />
                ) : (
                  <Cloth key={piece.name} piece={piece} index={i} progress={scrollYProgress} />
                )
              )}
            </div>
            <div className="mt-6 md:mt-8">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium"><Scale className="h-4 w-4 text-brand" /> Cabin bag</span>
                <span className="tabular-nums text-muted-foreground">{(grams / 1000).toFixed(1)} of 7.0 kg</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-meter/15">
                <div className="h-full rounded-full bg-meter transition-[width] duration-500" style={{ width: `${(grams / 7000) * 100}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PackingStory;
