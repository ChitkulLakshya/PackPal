import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { ArrowLeft, Check, DoorOpen, PartyPopper } from "lucide-react";
import { forwardRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatWeight, itemWeight } from "@/lib/baggage";
import { categoryInfo } from "@/lib/constants";
import { LAYERS, packSteps, type Layer } from "@/lib/packOrder";
import { updateTrip } from "@/lib/tripStore";
import type { Trip, TripItem } from "@/lib/types";
import type { PackMode } from "./PackTab";

const SWIPE = 110;

interface ItemCardProps {
  item: TripItem;
  bag?: string;
  person?: string;
  onSwipe: (packed: boolean) => void;
}

const ItemCard = forwardRef<HTMLDivElement, ItemCardProps>(({ item, bag, person, onSwipe }, ref) => {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-8, 8]);
  const { icon: Icon } = categoryInfo(item.category);
  const drop = (_: unknown, { offset }: PanInfo) => {
    if (Math.abs(offset.x) > SWIPE) onSwipe(offset.x > 0);
  };
  return (
    <motion.div
      ref={ref} drag="x" dragSnapToOrigin dragElastic={0.6} dragConstraints={{ left: 0, right: 0 }} onDragEnd={drop} style={{ x, rotate }}
      initial={{ opacity: 0, y: -50, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 130, scale: 0.6, transition: { duration: 0.22 } }} transition={{ type: "spring", stiffness: 340, damping: 28 }}
      className="cursor-grab touch-pan-y select-none rounded-3xl border border-border bg-card p-7 text-center shadow-xl active:cursor-grabbing"
    >
      <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground"><Icon className="h-9 w-9" /></span>
      <p className="mt-5 text-balance font-display text-3xl font-bold leading-tight">{item.name}{item.qty > 1 && ` ×${item.qty}`}</p>
      <p className="mt-2 min-h-6 text-muted-foreground">{item.reason}</p>
      <p className="mt-4 text-sm font-medium">{[person && `For ${person}`, bag, item.weight > 0 && formatWeight(itemWeight(item))].filter(Boolean).join(", ")}</p>
    </motion.div>
  );
});
ItemCard.displayName = "ItemCard";

/** Packs one thing at a time in a sensible order, then checks what is still in use at the door. */
const PackSession = ({ trip, mode, scope, onClose }: { trip: Trip; mode: PackMode; scope: TripItem[]; onClose: () => void }) => {
  const field = mode === "out" ? "packed" : "returned";
  // Fixed when the session opens, so ticking things off does not reshuffle it.
  const [steps] = useState(() => packSteps(trip, scope.filter((i) => !i[field])).map((s): typeof s => (mode === "home" && s.layer === "last" ? { ...s, layer: "top" as Layer } : s)));
  const cards = steps.filter((s) => s.layer !== "last");
  const [at, setAt] = useState(0);

  const set = (id: string, value: boolean) => updateTrip(trip.id, (t) => ({ items: t.items.map((i) => (i.id === id ? { ...i, [field]: value } : i)) }));
  const item = trip.items.find((i) => i.id === cards[at]?.id);
  const next = trip.items.find((i) => i.id === cards[at + 1]?.id);
  const answer = (packed: boolean) => {
    if (!item) return;
    if (packed) set(item.id, true);
    setAt(at + 1);
  };
  const back = () => {
    set(cards[at - 1].id, false);
    setAt(at - 1);
  };

  const atDoor = steps.slice(cards.length).flatMap((s) => trip.items.find((i) => i.id === s.id) ?? []);
  const skipped = cards.flatMap((s) => trip.items.find((i) => i.id === s.id && !i[field]) ?? []);
  const rest = [...atDoor, ...skipped];
  const layer = item && LAYERS[cards[at].layer];
  const allIn = rest.every((i) => i[field]);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-dvh max-w-xl flex-col gap-5 overflow-hidden sm:h-[min(640px,calc(100dvh-2rem))]">
        {item && layer ? (
          <>
            <div className="pr-8">
              <DialogTitle className="text-2xl">{mode === "home" ? "Look around the room" : layer.title}</DialogTitle>
              <DialogDescription className="mt-1">{mode === "home" ? "Sockets, shower, safe, and under the bed." : layer.hint}</DialogDescription>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-meter/15" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={at}>
              <motion.div className="h-full rounded-full bg-meter" initial={false} animate={{ width: `${(at / cards.length) * 100}%` }} />
            </div>
            <p className="sr-only" aria-live="polite">{item.name}{item.qty > 1 && `, ${item.qty}`}. {at + 1} of {cards.length}.</p>
            <div className="grid min-h-0 flex-1 place-items-center py-2">
              <div className="w-full max-w-sm">
                <AnimatePresence mode="popLayout" initial={false}>
                  <ItemCard key={item.id} item={item} onSwipe={answer} bag={trip.bags.length > 1 ? trip.bags.find((b) => b.id === item.bagId)?.name : undefined} person={trip.travellers.length > 1 ? trip.travellers.find((t) => t.id === item.travellerId)?.name : undefined} />
                </AnimatePresence>
              </div>
            </div>
            <p className="min-h-5 text-center text-sm text-muted-foreground">{next ? `Next: ${next.name}` : atDoor.length ? "Next: the door check" : "That is the last one"}</p>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" className="h-14 w-12" aria-label="Go back one" disabled={at === 0} onClick={back}><ArrowLeft /></Button>
              <Button variant="outline" className="h-14 flex-1 text-base" onClick={() => answer(false)}>Not yet</Button>
              <Button autoFocus className="h-14 flex-[2] text-base" onClick={() => answer(true)}><Check /> It is in</Button>
            </div>
          </>
        ) : (
          <>
            <div className="pr-8">
              <DialogTitle className="flex items-center gap-3 text-2xl">{allIn ? <PartyPopper className="h-7 w-7 text-brand" /> : <DoorOpen className="h-7 w-7 text-brand" />} {allIn ? (mode === "out" ? "All packed. Have a great trip!" : "Nothing left behind") : mode === "out" ? "Before you lock the door" : "Still missing"}</DialogTitle>
              <DialogDescription className="mt-1">{allIn ? "You can close this now." : mode === "out" ? "You need these until the last minute. Open this check again when you leave." : "These did not make it back into a bag yet."}</DialogDescription>
            </div>
            <ul className="-mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2">
              {rest.map((i) => (
                <li key={i.id}>
                  <label className="flex cursor-pointer items-center gap-4 rounded-xl px-3 py-3 text-lg hover:bg-muted">
                    <input type="checkbox" className="peer sr-only" checked={i[field]} onChange={() => set(i.id, !i[field])} />
                    <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-md border-2 border-muted-foreground/40 text-transparent peer-checked:border-meter peer-checked:bg-meter peer-checked:text-card peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2"><Check className="h-5 w-5" strokeWidth={3} /></span>
                    <span className="peer-checked:text-muted-foreground peer-checked:line-through">{i.name}{i.qty > 1 && ` ×${i.qty}`}</span>
                    {trip.travellers.length > 1 && <span className="ml-auto text-sm text-muted-foreground">{trip.travellers.find((t) => t.id === i.travellerId)?.name}</span>}
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              {cards.length > 0 && <Button variant="ghost" size="icon" className="h-14 w-12" aria-label="Go back one" onClick={back}><ArrowLeft /></Button>}
              <Button className="h-14 flex-1 text-base" onClick={onClose}>{allIn ? "Done" : "Close"}</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PackSession;
