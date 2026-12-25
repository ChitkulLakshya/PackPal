import { AnimatePresence, motion } from "framer-motion";
import { Copy, Luggage, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { forwardRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import SyncBadge from "@/components/layout/SyncBadge";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { tripTypeInfo } from "@/lib/constants";
import { copyTrip } from "@/lib/createTrip";
import { countdownLabel, daysBetween, formatRange, shiftDay, today, tripPhase } from "@/lib/dates";
import { tripTitle } from "@/lib/exporters";
import { addTrip, deleteTrip, useTrips } from "@/lib/tripStore";
import type { Trip } from "@/lib/types";

const TripCard = forwardRef<HTMLLIElement, { trip: Trip; index: number }>(({ trip, index }, ref) => {
  const navigate = useNavigate();
  const packed = trip.items.filter((i) => i.packed).length;
  const phase = tripPhase(trip);
  const title = tripTitle(trip);

  const remove = () => {
    deleteTrip(trip.id);
    toast("Trip deleted", { description: title, action: { label: "Undo", onClick: () => addTrip({ ...trip, updatedAt: new Date().toISOString() }) } });
  };
  const reuse = () => {
    const start = shiftDay(today(), 14);
    const copy = copyTrip(trip, start, shiftDay(start, daysBetween(trip.startDate, trip.endDate)));
    addTrip(copy);
    toast.success("Copied. Set the new dates under Edit trip.");
    navigate(`/trips/${copy.id}`);
  };

  return (
    <motion.li ref={ref} layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.35, delay: Math.min(index, 6) * 0.05 }} className="group relative flex flex-col rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <span className="text-4xl" aria-hidden>{tripTypeInfo(trip.tripType).emoji}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="relative z-10 -mr-2 -mt-2" aria-label={`Options for ${title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={reuse}><Copy className="mr-2 h-4 w-4" /> Use again</DropdownMenuItem>
            <DropdownMenuItem onSelect={remove} className="text-destructive"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <h3 className="mt-4 text-xl font-bold"><Link to={`/trips/${trip.id}`} className="line-clamp-2 after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring">{title}</Link></h3>
      <p className="mt-1 text-sm text-muted-foreground">{formatRange(trip.startDate, trip.endDate)}</p>
      <div className="mt-auto pt-6">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-medium">{phase === "past" && !trip.reviewedAt && packed > 0 ? "How did it go?" : countdownLabel(trip)}</span>
          <span className="text-muted-foreground">{packed} of {trip.items.length}</span>
        </div>
        <Progress value={trip.items.length ? (packed / trip.items.length) * 100 : 0} className="h-2" aria-label={`${title}: packing progress`} />
      </div>
    </motion.li>
  );
});
TripCard.displayName = "TripCard";

const MyTrips = () => {
  const trips = useTrips();
  const [showPast, setShowPast] = useState(false);
  const current = trips.filter((t) => tripPhase(t) !== "past").sort((a, b) => a.startDate.localeCompare(b.startDate));
  const past = trips.filter((t) => tripPhase(t) === "past").sort((a, b) => b.startDate.localeCompare(a.startDate));
  const pastOpen = showPast || current.length === 0;

  return (
    <div className="container px-4 py-12">
      <PageHeader title="My trips" action={trips.length > 0 && <Button asChild variant="hero"><Link to="/new-trip"><Plus /> New trip</Link></Button>} />
      {trips.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border-2 border-dashed border-border px-6 py-20 text-center">
          <Luggage className="mx-auto h-20 w-20 text-brand" strokeWidth={1.25} />
          <h2 className="mt-6 text-2xl font-bold">Your suitcase is still empty</h2>
          <p className="mx-auto mt-2 max-w-md text-muted-foreground">Create a trip from scratch, or start from a template and adjust it.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild variant="hero"><Link to="/new-trip"><Plus /> New trip</Link></Button>
            <Button asChild variant="outline"><Link to="/templates">Browse templates</Link></Button>
          </div>
        </motion.div>
      ) : (
        <>
          <div className="mb-5"><SyncBadge /></div>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">{current.map((trip, i) => <TripCard key={trip.id} trip={trip} index={i} />)}</AnimatePresence>
          </ul>
          {past.length > 0 && (
            <section className={current.length ? "mt-14" : ""}>
              <div className="mb-5 flex items-center gap-4">
                <h2 className="text-2xl font-bold">Past trips</h2>
                {current.length > 0 && <Button variant="outline" size="sm" aria-expanded={pastOpen} onClick={() => setShowPast(!showPast)}>{pastOpen ? "Hide" : `Show ${past.length}`}</Button>}
              </div>
              {pastOpen && (
                <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  <AnimatePresence mode="popLayout">{past.map((trip, i) => <TripCard key={trip.id} trip={trip} index={i} />)}</AnimatePresence>
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default MyTrips;
