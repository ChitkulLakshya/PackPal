import { Loader2, Luggage, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { autoAssign, formatWeight, itemWeight } from "@/lib/baggage";
import { CATEGORIES } from "@/lib/constants";
import { formatRange } from "@/lib/dates";
import { createBag } from "@/lib/createTrip";
import { tripTitle } from "@/lib/exporters";
import { newId } from "@/lib/ids";
import { decodeTrip } from "@/lib/share";
import { defaultTasks } from "@/lib/timeline";
import { addTrip } from "@/lib/tripStore";
import type { Trip } from "@/lib/types";

const Shared = () => {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null | undefined>(undefined);

  useEffect(() => {
    let current = true;
    void decodeTrip(hash.slice(1)).then((found) => { if (current) setTrip(found); });
    return () => { current = false; };
  }, [hash]);

  if (trip === undefined) return <div className="grid min-h-[60vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-brand" /></div>;
  if (trip === null) {
    return (
      <div className="container flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
        <Luggage className="h-16 w-16 text-brand" strokeWidth={1.25} />
        <h1 className="mt-5 text-3xl font-bold">This link is incomplete</h1>
        <p className="mt-2 max-w-md text-muted-foreground">Part of it may have been cut off when it was sent. Ask for the link again and open all of it.</p>
        <Button asChild className="mt-6"><Link to="/new-trip">Make your own list</Link></Button>
      </div>
    );
  }

  const save = () => {
    const bags = [createBag("cabin")];
    addTrip({ ...trip, travellers: [{ id: newId(), name: "Me" }], bags, items: autoAssign({ bags, items: trip.items }), tasks: defaultTasks(trip) });
    toast.success("Added to your trips");
    navigate(`/trips/${trip.id}`);
  };

  return (
    <div className="container max-w-4xl px-4 py-12">
      <PageHeader title={tripTitle(trip)} action={<Button variant="hero" size="lg" onClick={save}><Plus /> Save to my trips</Button>}>
        Someone shared this packing list with you. {formatRange(trip.startDate, trip.endDate)}, {trip.items.length} items, about {formatWeight(trip.items.reduce((sum, i) => sum + itemWeight(i), 0))}.
      </PageHeader>
      <div className="gap-5 sm:columns-2">
        {CATEGORIES.map((c) => {
          const items = trip.items.filter((i) => i.category === c.id);
          return items.length > 0 && (
            <section key={c.id} className="mb-5 break-inside-avoid rounded-2xl border border-border bg-card p-5">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold"><c.icon className="h-5 w-5 text-brand" /> {c.label}</h2>
              <ul className="space-y-1.5">{items.map((i) => <li key={i.id} className="flex justify-between gap-3"><span>{i.name}</span>{i.qty > 1 && <span className="text-muted-foreground">×{i.qty}</span>}</li>)}</ul>
            </section>
          );
        })}
      </div>
    </div>
  );
};

export default Shared;
