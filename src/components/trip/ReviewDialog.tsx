import { X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateTrip } from "@/lib/tripStore";
import type { Trip } from "@/lib/types";
import { cn } from "@/lib/utils";

/** After the trip: what stayed in the bag, and what was missing? Feeds the next list. */
const ReviewDialog = ({ trip, onClose }: { trip: Trip; onClose: () => void }) => {
  const packed = trip.items.filter((i) => i.packed);
  const names = [...new Set(packed.map((i) => i.name))];
  const [unused, setUnused] = useState(() => new Set(packed.filter((i) => i.unused).map((i) => i.name)));
  const [forgotten, setForgotten] = useState(trip.forgotten);
  const [missing, setMissing] = useState("");

  const toggle = (name: string) => setUnused((current) => {
    const next = new Set(current);
    if (!next.delete(name)) next.add(name);
    return next;
  });
  const addMissing = () => {
    const name = missing.trim();
    if (name && !forgotten.some((f) => f.toLowerCase() === name.toLowerCase())) setForgotten([...forgotten, name]);
    setMissing("");
    return name;
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const last = missing.trim();
    updateTrip(trip.id, (t) => ({
      items: t.items.map((i) => ({ ...i, unused: i.packed && unused.has(i.name) })),
      // Count what is still in the text box too.
      forgotten: last && !forgotten.some((f) => f.toLowerCase() === last.toLowerCase()) ? [...forgotten, last] : forgotten,
      reviewedAt: new Date().toISOString(),
    }));
    toast.success("Saved. Your next list will take this into account.");
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <form onSubmit={submit} className="space-y-6">
          <DialogHeader><DialogTitle className="text-2xl">How did you pack?</DialogTitle><DialogDescription>Two quick questions that make your next list better.</DialogDescription></DialogHeader>
          <fieldset>
            <legend className="mb-3 font-semibold">What did you never use? Tap everything that stayed in the bag.</legend>
            <div className="flex flex-wrap gap-2">
              {names.map((name) => <button key={name} type="button" aria-pressed={unused.has(name)} onClick={() => toggle(name)} className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", unused.has(name) ? "border-primary bg-primary font-medium text-primary-foreground" : "border-border hover:bg-muted")}>{name}</button>)}
            </div>
          </fieldset>
          <div className="space-y-3">
            <Label htmlFor="missing" className="text-base font-semibold">What did you miss?</Label>
            <div className="flex gap-2">
              <Input id="missing" value={missing} maxLength={120} placeholder="Ear plugs" onChange={(e) => setMissing(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addMissing(); } }} />
              <Button type="button" variant="outline" onClick={addMissing}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {forgotten.map((name) => <span key={name} className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pl-3 pr-1 text-sm">{name}<button type="button" className="rounded-full p-1 hover:bg-background" aria-label={`Remove ${name}`} onClick={() => setForgotten(forgotten.filter((f) => f !== name))}><X className="h-3.5 w-3.5" /></button></span>)}
            </div>
          </div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Not now</Button><Button type="submit">Save review</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ReviewDialog;
